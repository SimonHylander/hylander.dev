import { createCsrfMiddleware, createMiddleware, createStart } from "@tanstack/react-start";
import { retiredPaths } from "@/lib/redirects";

/** Every page that exists, from vite.config.ts. */
const pagePaths = new Set<string>(import.meta.env.VITE_PAGE_PATHS.split(","));

/** Paths that take methods other than GET and HEAD. Every other path is a page, file or image. */
const writablePaths = /^\/(api\/ask|_serverFn\/)/;

const methodNotAllowed = () => new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });

const permanentRedirect = (location: string) => new Response(null, { status: 308, headers: { Location: location } });

/**
 * HTTP behaviour Next had for free:
 * - `/cv/` and `/work//treddy-se` answer 308 with the normalized path. TanStack Router redirects with a
 *   307, and server routes not at all. On Vercel, `trailingSlash: false` in vercel.json handles the
 *   trailing slash at the edge, before ISR drops the query string.
 * - Retired paths redirect whatever their case, as Next's redirects() did. The exact lower-case paths are
 *   also Nitro route rules, which Vercel serves at the edge.
 * - POST, PUT and the rest answer 405 on pages and files that exist, and 404 elsewhere. TanStack Start
 *   renders the page with a 200.
 */
const nextHttp = createMiddleware().server(async ({ request, next }) => {
  const { pathname, search } = new URL(request.url);
  const normalized = pathname.replace(/\/{2,}/g, "/").replace(/(.)\/+$/, "$1");
  if (normalized !== pathname) return permanentRedirect(normalized + search);

  const retired = retiredPaths[pathname.toLowerCase()];
  if (retired) return permanentRedirect(retired + search);

  if (request.method === "GET" || request.method === "HEAD" || writablePaths.test(pathname)) return next();
  // Known pages answer without rendering. The home page's loader would otherwise call GitHub.
  if (pagePaths.has(pathname)) return methodNotAllowed();
  const result = await next();
  return result.response.status === 404 ? result : methodNotAllowed();
});

// Defining a start instance replaces the default request middleware, so the CSRF check is added back.
// GET server functions only read public data, and the CDN caches the heatmap call, so only writes are checked.
const csrf = createCsrfMiddleware({ filter: ({ handlerType, request }) => handlerType === "serverFn" && request.method !== "GET" });

export const startInstance = createStart(() => ({ requestMiddleware: [nextHttp, csrf] }));
