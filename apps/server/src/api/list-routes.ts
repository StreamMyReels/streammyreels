import type { ListRow } from '@streammyreels/db';
import {
  createListSchema,
  updateListSchema,
  type VideoList,
} from '@streammyreels/shared';
import { Hono } from 'hono';
import type { AppOptions } from './app-options.ts';
import { OWNER } from './owner.ts';
import { readJson } from './read-json.ts';

const toList = ({ id, name, downloadIds }: ListRow): VideoList => ({
  id,
  name,
  downloadIds,
});

/** Lists that users make of their videos. */
export function listRoutes({ lists }: Pick<AppOptions, 'lists'>): Hono {
  const app = new Hono();

  app.get('/', async (c) => c.json((await lists.list(OWNER)).map(toList)));

  app.post('/', async (c) => {
    const { name } = await readJson(c, createListSchema, 'Enter a name');
    return c.json(toList(await lists.add(OWNER, name)), 201);
  });

  app.patch('/:id', async (c) => {
    const { name, downloadIds } = await readJson(
      c,
      updateListSchema,
      'Send a name or the ids of the videos',
    );
    const id = c.req.param('id');
    let found = true;
    if (name) found = await lists.rename(OWNER, id, name);
    if (downloadIds) found = await lists.setItems(OWNER, id, downloadIds);
    return found ? c.body(null, 204) : c.json({ error: 'Not found' }, 404);
  });

  app.delete('/:id', async (c) =>
    (await lists.remove(OWNER, c.req.param('id')))
      ? c.body(null, 204)
      : c.json({ error: 'Not found' }, 404),
  );

  return app;
}
