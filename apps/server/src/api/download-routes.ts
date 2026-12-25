import { createDownloadSchema } from '@streammyreels/shared';
import { Hono } from 'hono';
import { removeVideo } from '../storage/index.ts';
import type { AppOptions } from './app-options.ts';
import { OWNER } from './owner.ts';
import { readJson } from './read-json.ts';
import { toDownload } from './to-download.ts';

/** Lists and removes downloads, and adds single videos. */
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

  app.put('/:id/watched', async (c) =>
    (await store.markWatched(OWNER, c.req.param('id')))
      ? c.body(null, 204)
      : c.json({ error: 'Not found' }, 404),
  );

  app.put('/:id/queued', async (c) =>
    (await store.queueIgnored(OWNER, [c.req.param('id')]))
      ? c.body(null, 204)
      : c.json({ error: 'Not found' }, 404),
  );

  app.delete('/:id', async (c) => {
    const row = await store.get(OWNER, c.req.param('id'));
    if (!row) return c.json({ error: 'Not found' }, 404);
    // A channel or playlist goes on listing what it has. An old version, or a
    // new one that is not there yet, is not what it lists.
    const listed =
      row.subscriptionId &&
      row.version === null &&
      (row.status === 'done' || !row.replacesId);
    if (listed) await store.ignore(OWNER, row.id);
    else await store.remove(OWNER, row.id);
    if (row.storageKey) await removeVideo(storage, row.storageKey);
    return c.body(null, 204);
  });

  return app;
}
