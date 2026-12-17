import {
  createDownloadSchema,
  createDownloadsSchema,
} from '@streammyreels/shared';
import { Hono } from 'hono';
import { removeVideo } from '../storage/index.ts';
import type { AppOptions } from './app-options.ts';
import { OWNER } from './owner.ts';
import { readJson } from './read-json.ts';
import { toDownload } from './to-download.ts';

/** Lists, adds and removes downloads. */
export function downloadRoutes({
  store,
  storage,
}: Pick<AppOptions, 'store' | 'storage'>): Hono {
  const app = new Hono();

  app.get('/', async (c) => c.json((await store.list(OWNER)).map(toDownload)));

  app.post('/', async (c) => {
    const { url } = await readJson(
      c,
      createDownloadSchema,
      'Enter a valid link',
    );
    return c.json(toDownload(await store.add(OWNER, url)), 201);
  });

  app.post('/many', async (c) => {
    const { videos } = await readJson(
      c,
      createDownloadsSchema,
      'Send the links and titles of the videos',
    );
    await store.addMany(OWNER, videos);
    return c.body(null, 204);
  });

  app.put('/:id/watched', async (c) =>
    (await store.markWatched(OWNER, c.req.param('id')))
      ? c.body(null, 204)
      : c.json({ error: 'Not found' }, 404),
  );

  app.delete('/:id', async (c) => {
    const row = await store.remove(OWNER, c.req.param('id'));
    if (!row) return c.json({ error: 'Not found' }, 404);
    if (row.storageKey) await removeVideo(storage, row.storageKey);
    return c.body(null, 204);
  });

  return app;
}
