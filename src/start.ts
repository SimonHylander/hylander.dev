import { createCsrfMiddleware, createMiddleware, createStart } from "@tanstack/react-start";

/** Paths that take methods other than GET and HEAD. Every other path is a page, file or image. */
const writablePaths = /^\/(api\/ask|_serverFn\/)/;

/**
 * HTTP behaviour Next had for free:
 * - `/cv/` answers 308 to `/cv`. TanStack Router redirects with a 307, and server routes not at all.
 *   On Vercel, `trailingSlash: false` in vercel.json does this at the edge before ISR, which ignores
 *   query strings and would otherwise cache one redirect target for every query.
 * - POST, PUT and the rest answer 405 on pages and files. TanStack Start renders the page with a 200.
 */
const nextHttp = createMiddleware().server(({ request, next }) => {
  const { pathname, search } = new URL(request.url);
  if (pathname !== "/" && pathname.endsWith("/")) {
    return new Response(null, { status: 308, headers: { Location: pathname.replace(/\/+$/, "") + search } });
  }
  if (request.method !== "GET" && request.method !== "HEAD" && !writablePaths.test(pathname)) {
    return new Response(null, { status: 405, headers: { Allow: "GET" } });
  }
  return next();
});

// Defining a start instance replaces the default request middleware, so the CSRF check for server functions is added back.
const csrf = createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === "serverFn" });

export const startInstance = createStart(() => ({ requestMiddleware: [nextHttp, csrf] }));
