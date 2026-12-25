const ROUTES =
  /^\/api\/(health|lookups|settings|downloads(\/many|\/:id(\/(file|thumbnail|watched))?)?|lists(\/:id)?|subscriptions(\/check|\/:id)?)$/;

/** Names a path without its ids, so that the number of routes stays small. */
export function routeName(path: string): string {
  if (!path.startsWith('/api/')) return 'web';
  const route = path.replace(
    /^(\/api\/(?:downloads|lists|subscriptions))\/(?!(?:many|check)$)[^/]+/,
    '$1/:id',
  );
  return ROUTES.test(route) ? route : 'other';
}
