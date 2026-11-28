/**
 * A handler for the methods a server route does not serve. Next answered them with 405. Without it,
 * TanStack Start renders an empty page with status 200.
 */
export const methodNotAllowed = (allow: string) => () => new Response(null, { status: 405, headers: { Allow: allow } });
