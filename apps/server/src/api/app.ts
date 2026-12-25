import { serveStatic } from '@hono/node-server/serve-static';
import type { Health } from '@streammyreels/shared';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import type { AppOptions } from './app-options.ts';
import { downloadRoutes } from './download-routes.ts';
import { hostCheck } from './host-check.ts';
import { listRoutes } from './list-routes.ts';
import { lookupRoutes } from './lookup-routes.ts';
import { mediaRoutes } from './media-routes.ts';
import { searchRoutes } from './search-routes.ts';
import { settingsRoutes } from './settings-routes.ts';
import { subscriptionRoutes } from './subscription-routes.ts';
import { watchRoutes } from './watch-routes.ts';

/** Enough for a channel with as many videos as the app reads. */
const MAX_BODY_BYTES = 4 * 1024 * 1024;

export function createApp(options: AppOptions): Hono {
  const { metrics, WEB_DIR, CORS_ORIGIN, ALLOWED_HOSTS } = options;
  const app = new Hono();
  if (metrics) {
    app.use(async (c, next) => {
      const start = performance.now();
      await next();
      const seconds = (performance.now() - start) / 1000;
      metrics.onRequest(c.req.method, c.req.path, c.res.status, seconds);
    });
  }
  app.use(hostCheck(ALLOWED_HOSTS));
  if (CORS_ORIGIN) app.use('/api/*', cors({ origin: CORS_ORIGIN.split(',') }));

  app.use(
    '/api/*',
    bodyLimit({
      maxSize: MAX_BODY_BYTES,
      onError: (c) => c.json({ error: 'Too much at once' }, 413),
    }),
  );

  app.get('/api/health', (c) => c.json({ status: 'ok' } satisfies Health));
  app.route('/api/downloads', downloadRoutes(options));
  app.route('/api/downloads', mediaRoutes(options));
  app.route('/api/downloads', watchRoutes(options));
  app.route('/api/search', searchRoutes(options));
  app.route('/api/lookups', lookupRoutes(options));
  app.route('/api/subscriptions', subscriptionRoutes(options));
  app.route('/api/lists', listRoutes(options));
  app.route('/api/settings', settingsRoutes(options));
  app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404));
  if (WEB_DIR) app.use('*', serveStatic({ root: WEB_DIR }));
  return app;
}
