import { createRouter } from "@tanstack/react-router";
import { NotFound } from "@/components/not-found";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  return createRouter({
    routeTree,
    scrollRestoration: true,
    defaultNotFoundComponent: NotFound,
    // Next matched paths case-sensitively, so /CV was a 404 rather than a second copy of /cv.
    caseSensitive: true,
    // Next's Link prefetched the next page. Load a route's code and data when a link is hovered or focused.
    defaultPreload: "intent",
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
