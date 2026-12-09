/* The site is deployed from the repo root, so the repo's own files would be public too.
   Answer 404 for those; everything else falls through to the static files. _routes.json
   keeps this function to the paths below, but it is safe even without it. */
const PRIVATE = /^\/(?:(?:tests|migrations|functions|docs|scripts|node_modules)(?:\/|$)|(?:build\.py|schema\.sql|README\.md|vercel\.json)$|\.(?!well-known\/))/i;

export const onRequest = ctx => {
  let path = new URL(ctx.request.url).pathname;
  try { path = decodeURIComponent(path); } catch (e) { return new Response('Bad request', { status: 400 }); }
  if (PRIVATE.test(path)) return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'x-robots-tag': 'noindex', 'cache-control': 'no-store' } });
  return ctx.next();
};
