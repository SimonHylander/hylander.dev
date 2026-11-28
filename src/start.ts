import { createCsrfMiddleware, createMiddleware, createStart } from "@tanstack/react-start";

/**
 * Next answered `/cv/` with a 308 to `/cv`. TanStack Router redirects with a 307, and server routes
 * not at all. On Vercel, `trailingSlash: false` in vercel.json does this at the edge before ISR, which
 * ignores query strings and would otherwise cache one redirect target for every query.
 */
const trailingSlash = createMiddleware().server(({ request, next }) => {
  const { pathname, search } = new URL(request.url);
  if (pathname === "/" || !pathname.endsWith("/")) return next();
  return new Response(null, { status: 308, headers: { Location: pathname.replace(/\/+$/, "") + search } });
});

// Defining a start instance replaces the default request middleware, so the CSRF check for server functions is added back.
const csrf = createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === "serverFn" });

export const startInstance = createStart(() => ({ requestMiddleware: [trailingSlash, csrf] }));
