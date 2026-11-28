import handler, { createServerEntry } from "@tanstack/react-start/server-entry";

/** The Ask API and server functions keep their own content negotiation. */
const apiPaths = /^\/(api\/|_serverFn\/)/;
const acceptsHtml = /(^|,)\s*(\*\/\*|text\/html)/;

export default createServerEntry({
  fetch(request, opts) {
    // Next answered a page with HTML whatever the Accept header said. TanStack Start answers 406 when
    // Accept leaves HTML out, so page requests are treated as accepting anything.
    const isPageRead = (request.method === "GET" || request.method === "HEAD") && !apiPaths.test(new URL(request.url).pathname);
    if (!isPageRead || acceptsHtml.test(request.headers.get("Accept") ?? "*/*")) return handler.fetch(request, opts);
    const headers = new Headers(request.headers);
    headers.set("Accept", "*/*");
    // Built from its parts: the server hands over its own Request class, which `new Request(request)` cannot copy.
    return handler.fetch(new Request(request.url, { method: request.method, headers, signal: request.signal }), opts);
  },
});
