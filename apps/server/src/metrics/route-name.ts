/** Names a path without its ids, so that the number of routes stays small. */
export function routeName(path: string): string {
  if (!path.startsWith('/api/')) return 'web';
  const route = path.replace(/^(\/api\/downloads)\/[^/]+/, '$1/:id');
  const known = /^\/api\/(health|downloads(\/:id(\/(file|thumbnail))?)?)$/.test(
    route,
  );
  return known ? route : 'other';
}
