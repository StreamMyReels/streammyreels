import { createDownloadSchema } from '@streammyreels/shared';
import { Hono } from 'hono';
import { thumbnailKey } from '../storage/index.ts';
import type { AppOptions } from './app-options.ts';
import { OWNER } from './owner.ts';
import { toDownload } from './to-download.ts';

/** Lists, adds and removes downloads. */
export function downloadRoutes({
  store,
  storage,
}: Pick<AppOptions, 'store' | 'storage'>): Hono {
  const app = new Hono();

  app.get('/', async (c) => c.json((await store.list(OWNER)).map(toDownload)));

  app.post('/', async (c) => {
    // Browsers ask before sending JSON to another site, so this also stops
    // other web pages from adding downloads.
    if (!c.req.header('content-type')?.startsWith('application/json')) {
      return c.json({ error: 'Send JSON' }, 415);
    }
    const body = createDownloadSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!body.success) return c.json({ error: 'Enter a valid link' }, 400);
    return c.json(toDownload(await store.add(OWNER, body.data.url)), 201);
  });

  app.delete('/:id', async (c) => {
    const row = await store.remove(OWNER, c.req.param('id'));
    if (!row) return c.json({ error: 'Not found' }, 404);
    if (row.storageKey) {
      await storage.remove(row.storageKey);
      await storage.remove(thumbnailKey(row.storageKey));
    }
    return c.body(null, 204);
  });

  return app;
}
