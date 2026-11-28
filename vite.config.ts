import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import mdx from "@mdx-js/rollup";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import { imagetools } from "vite-imagetools";
import rehypeCode from "./src/lib/rehype-code.mjs";

// Old routes from the previous site. /resume became /cv, the rest folded into the home page.
const retiredRoutes = ["/projects", "/contact", "/skills", "/bragdoc"];
const permanent = (to: string) => ({ redirect: { to, status: 308 } });

// BotID's challenge script and API, proxied through the site with the headers botid/next/config set.
const botIdPath = "/149e9513-01fa-4fb0-aad4-566afd725d1b/2d206a39-8ed7-437e-a3be-862e0f06eea3";
const botIdHeaders = { "X-Frame-Options": "SAMEORIGIN", "Content-Security-Policy": "frame-ancestors 'self'" };

// ISR ignores query strings, like Next's static pages, so ?utm_source=… does not render a new copy.
const isr = (expiration: number | false) => ({ isr: { expiration, allowQuery: [] } });

/** The `export const metadata = {…}` block at the top of an MDX file. */
const metadataBlock = (source: string) => source.match(/^export const metadata = \{[\s\S]*?^\};?$/m)?.[0];
const isDraft = (source: string) => /\bdraft:\s*true\b/.test(metadataBlock(source) ?? "");

/** Published MDX pages in one content folder, as URL paths. */
const publishedPages = (folder: "work" | "writing") =>
  readdirSync(`src/content/${folder}`)
    .filter((file) => file.endsWith(".mdx") && !isDraft(readFileSync(`src/content/${folder}/${file}`, "utf8")))
    .map((file) => `/${folder}/${file.slice(0, -".mdx".length)}`);

// The prerender step reports a failed page as an unhandled rejection and the build still exits 0. Fail it,
// so invalid content metadata stops a deploy as it did with Next.
process.on("unhandledRejection", () => {
  process.exitCode = 1;
});

/** Set once Vite resolves its config: drafts render in `pnpm dev` and in builds with VITE_SHOW_DRAFTS=1. */
let showDrafts = false;

const mdxPlugin = mdx({ rehypePlugins: [rehypeCode], providerImportSource: "/src/mdx-components.tsx" });

export default defineConfig({
  resolve: { tsconfigPaths: true },
  define: {
    // Versions the Open Graph image URLs, as Next did, so share caches fetch a new card after the renderer changes.
    "import.meta.env.VITE_OG_VERSION": JSON.stringify(
      createHash("sha256").update(readFileSync("src/lib/og-image.tsx")).digest("hex").slice(0, 16),
    ),
  },
  // Fonts stay separate files, so the CSS does not carry base64 copies of subsets a page never uses.
  build: { assetsInlineLimit: (file) => (file.endsWith(".woff2") ? false : undefined) },
  // The dev server's client dependency scan follows route files into src/lib/og-image.tsx and tries to
  // bundle resvg's native .node binary. The client never runs that code, so skip it.
  optimizeDeps: { exclude: ["@resvg/resvg-js"] },
  plugins: [
    {
      ...mdxPlugin,
      enforce: "pre",
      configResolved({ command }) {
        showDrafts = command === "serve" || process.env.VITE_SHOW_DRAFTS === "1";
      },
      // @mdx-js/rollup drops the query before matching, so it would compile the `?raw` imports in src/lib/ask-sources.ts too.
      async transform(code, id) {
        if (id.endsWith("?raw")) return null;
        // Next kept drafts on the server. A production build swaps a draft for a stub with no title,
        // summary or body, so none of its text reaches the client bundle.
        if (!showDrafts && id.endsWith(".mdx") && isDraft(code)) {
          return "export const metadata = { draft: true };\nexport default function MDXContent() {\n  return null;\n}\n";
        }
        const result = await mdxPlugin.transform.call(this, code, id);
        // Rollup and Rolldown type source map objects differently. Both accept the JSON string.
        return result && { code: result.code, map: JSON.stringify(result.map) };
      },
    },
    // Content screenshots become WebP at a 16 px placeholder width plus next/image's default widths and
    // quality, so browsers pick the same file Next served. Imported as an array of { src, width, height }.
    imagetools({
      defaultDirectives: (url) =>
        url.pathname.includes("/src/content/") && /\.(png|jpe?g|webp)$/.test(url.pathname)
          ? new URLSearchParams({ w: "16;640;750;828;1080;1200;1920", withoutEnlargement: "", format: "webp", quality: "75", as: "metadata" })
          : new URLSearchParams(),
    }),
    tailwindcss(),
    tanstackStart({
      // Built ahead of time like Next's static pages, so invalid content metadata fails the build. The
      // home page stays on daily ISR for the heatmap. Open Graph images have no file extension, so they
      // stay on ISR, which serves them as image/png.
      prerender: { enabled: true, crawlLinks: false, autoStaticPathsDiscovery: false },
      pages: ["/cv", "/robots.txt", "/sitemap.xml", ...publishedPages("work"), ...publishedPages("writing")].map(
        (path) => ({ path }),
      ),
    }),
    nitro({
      routeRules: {
        // Vercel ISR: the CDN keeps each page until the next deploy. The home page's GitHub heatmap
        // refreshes once a day. Requests that run code on every call opt out.
        "/**": isr(false),
        "/": isr(60 * 60 * 24),
        "/api/ask": { isr: false },
        "/_serverFn/**": { isr: false },
        [`${botIdPath}/a-4-a/c.js`]: { proxy: "https://api.vercel.com/bot-protection/v1/challenge", headers: botIdHeaders },
        [`${botIdPath}/**`]: { proxy: "https://api.vercel.com/bot-protection/v1/proxy/**", headers: botIdHeaders },
        "/resume": permanent("/cv"),
        "/work/treddy": permanent("/work/treddy-se"),
        ...Object.fromEntries(retiredRoutes.map((path) => [path, permanent("/")])),
      },
      // /api/ask streams for up to 30 seconds. One limit for every function: per-route functionRules
      // are routed after the ISR rules above, so /api/ask would never reach its own function.
      vercel: { functions: { maxDuration: 30 } },
    }),
    viteReact({ include: /\.(mdx|jsx|tsx|js|ts)$/ }),
  ],
});
