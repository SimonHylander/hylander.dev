import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import mdx from "@mdx-js/rollup";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import ts from "typescript";
import { defineConfig } from "vite";
import { imagetools } from "vite-imagetools";
import { retiredPaths } from "./src/lib/redirects.ts";
import rehypeCode from "./src/lib/rehype-code.mjs";

const permanent = (to: string) => ({ redirect: { to, status: 308 } });

/** A short hash of files, so a URL changes when they do. */
const version = (...files: string[]) =>
  createHash("sha256").update(files.map((file) => readFileSync(file, "utf8")).join("\0")).digest("hex").slice(0, 16);

// BotID's challenge script and API, proxied through the site with the headers botid/next/config set.
const botIdPath = "/149e9513-01fa-4fb0-aad4-566afd725d1b/2d206a39-8ed7-437e-a3be-862e0f06eea3";
const botIdHeaders = { "X-Frame-Options": "SAMEORIGIN", "Content-Security-Policy": "frame-ancestors 'self'" };

// ISR ignores query strings, like Next's static pages, so ?utm_source=… does not render a new copy.
// exposeErrBody keeps the site's own 404 page; Vercel replaces error bodies from ISR functions otherwise.
const isr = (expiration: number | false) => ({ isr: { expiration, allowQuery: [], exposeErrBody: true } });

/** The object literal of `export const metadata = …` at the top of an MDX file, read by the TypeScript parser. */
function metadataObject(source: string) {
  const start = source.search(/^export const metadata\b/m);
  if (start === -1) return undefined;
  const [statement] = ts.createSourceFile("metadata.ts", source.slice(start), ts.ScriptTarget.Latest).statements;
  let value = statement && ts.isVariableStatement(statement) ? statement.declarationList.declarations[0]?.initializer : undefined;
  while (value && (ts.isSatisfiesExpression(value) || ts.isAsExpression(value) || ts.isParenthesizedExpression(value))) {
    value = value.expression;
  }
  return value && ts.isObjectLiteralExpression(value) ? value : undefined;
}

const propertyName = (name: ts.PropertyName) => (ts.isIdentifier(name) || ts.isStringLiteral(name) ? name.text : undefined);

const isDraft = (source: string) =>
  metadataObject(source)?.properties.some(
    (property) =>
      ts.isPropertyAssignment(property) &&
      propertyName(property.name) === "draft" &&
      property.initializer.kind === ts.SyntaxKind.TrueKeyword,
  ) ?? false;

/**
 * `/<folder>/<slug>` for every MDX file registered in the folder's index.ts, as Next's generateStaticParams
 * read the collection. Drafts are left out unless VITE_SHOW_DRAFTS=1.
 */
function registeredPages(folder: "work" | "writing") {
  const directory = `src/content/${folder}`;
  const index = ts.createSourceFile("index.ts", readFileSync(`${directory}/index.ts`, "utf8"), ts.ScriptTarget.Latest);
  const files = new Map<string, string>();
  let modules: ts.ObjectLiteralExpression | undefined;
  const visit = (node: ts.Node): void => {
    const bindings = ts.isImportDeclaration(node) ? node.importClause?.namedBindings : undefined;
    if (bindings && ts.isNamespaceImport(bindings) && ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      files.set(bindings.name.text, node.moduleSpecifier.text);
    }
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "defineCollection") {
      const [, argument] = node.arguments;
      if (argument && ts.isObjectLiteralExpression(argument)) modules = argument;
    }
    ts.forEachChild(node, visit);
  };
  visit(index);
  if (!modules) throw new Error(`No defineCollection({ … }) in ${directory}/index.ts`);

  return modules.properties.map((property) => {
    const [slug, binding] = ts.isShorthandPropertyAssignment(property)
      ? [property.name.text, property.name.text]
      : ts.isPropertyAssignment(property) && ts.isIdentifier(property.initializer)
        ? [propertyName(property.name), property.initializer.text]
        : [];
    const file = binding && files.get(binding);
    if (!slug || !file) throw new Error(`Unsupported entry in ${directory}/index.ts: ${property.getText(index)}`);
    const draft = isDraft(readFileSync(`${directory}/${file}`, "utf8"));
    return draft && process.env.VITE_SHOW_DRAFTS !== "1" ? undefined : `/${folder}/${slug}`;
  }).filter((path) => path !== undefined);
}

/** Set once Vite resolves its config: drafts render in `pnpm dev` and in builds with VITE_SHOW_DRAFTS=1. */
let showDrafts = false;

const mdxPlugin = mdx({ rehypePlugins: [rehypeCode], providerImportSource: "/src/mdx-components.tsx" });

export default defineConfig({
  resolve: { tsconfigPaths: true },
  define: {
    // Versions the Open Graph image URLs per image route, as Next did, so share caches fetch a new card
    // after the renderer or that route changes.
    "import.meta.env.VITE_OG_SITE_VERSION": JSON.stringify(version("src/lib/og-image.tsx", "src/routes/opengraph-image.ts")),
    "import.meta.env.VITE_OG_WORK_VERSION": JSON.stringify(
      version("src/lib/og-image.tsx", "src/routes/work/$slug/opengraph-image.ts"),
    ),
    // @vercel/analytics/react reads these from process.env, which a Vite bundle does not have. Vercel sets
    // them for its framework presets, so pass them through as Next's adapter did.
    "import.meta.env.VITE_VERCEL_OBSERVABILITY_BASEPATH": JSON.stringify(
      process.env.VITE_VERCEL_OBSERVABILITY_BASEPATH ?? process.env.VERCEL_OBSERVABILITY_BASEPATH,
    ),
    "import.meta.env.VITE_VERCEL_OBSERVABILITY_CLIENT_CONFIG": JSON.stringify(
      process.env.VITE_VERCEL_OBSERVABILITY_CLIENT_CONFIG ?? process.env.VERCEL_OBSERVABILITY_CLIENT_CONFIG,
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
    tanstackStart(),
    nitro({
      // Built ahead of time like Next's static pages, so invalid content metadata fails the build. The home
      // page stays on daily ISR for the heatmap. Nitro's prerender, unlike TanStack Start's, registers the
      // files as static assets, so `pnpm start` serves them with ETags, and Vercel gets image/png overrides
      // for the extensionless Open Graph images.
      prerender: {
        routes: [
          "/cv",
          "/robots.txt",
          "/sitemap.xml",
          "/opengraph-image",
          ...registeredPages("work").flatMap((path) => [path, `${path}/opengraph-image`]),
          ...registeredPages("writing"),
        ],
        crawlLinks: false,
        failOnError: true,
      },
      routeRules: {
        // Vercel ISR: the CDN keeps each page until the next deploy. The home page's GitHub heatmap
        // refreshes once a day. Requests that run code on every call opt out.
        "/**": isr(false),
        "/": isr(60 * 60 * 24),
        "/api/ask": { isr: false },
        "/_serverFn/**": { isr: false },
        [`${botIdPath}/a-4-a/c.js`]: { proxy: "https://api.vercel.com/bot-protection/v1/challenge", headers: botIdHeaders },
        [`${botIdPath}/**`]: { proxy: "https://api.vercel.com/bot-protection/v1/proxy/**", headers: botIdHeaders },
        ...Object.fromEntries(Object.entries(retiredPaths).map(([path, to]) => [path, permanent(to)])),
      },
      // /api/ask streams for up to 30 seconds. One limit for every function: per-route functionRules
      // are routed after the ISR rules above, so /api/ask would never reach its own function.
      // Node 24, the version package.json and the Vercel project use. Nitro defaults to the newest runtime.
      vercel: { functions: { maxDuration: 30, runtime: "nodejs24.x" } },
    }),
    viteReact({ include: /\.(mdx|jsx|tsx|js|ts)$/ }),
  ],
});
