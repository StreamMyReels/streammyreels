import { updatePositionSchema } from '@streammyreels/shared';
import { Hono } from 'hono';
import type { AppOptions } from './app-options.ts';
import { OWNER } from './owner.ts';
import { readJson } from './read-json.ts';

/** Remembers how far a video was played, and tells what is said in it. */
export function watchRoutes({
  watching,
  transcripts,
}: Pick<AppOptions, 'watching' | 'transcripts'>): Hono {
  const app = new Hono();

  app.put('/:id/watched', async (c) =>
    (await watching.markWatched(OWNER, c.req.param('id')))
      ? c.body(null, 204)
      : c.json({ error: 'Not found' }, 404),
  );

  app.put('/:id/position', async (c) => {
    const { seconds } = await readJson(
      c,
      updatePositionSchema,
      'Enter a number of seconds',
    );
    return (await watching.savePosition(OWNER, c.req.param('id'), seconds))
      ? c.body(null, 204)
      : c.json({ error: 'Not found' }, 404);
  });

  app.get('/:id/transcript', async (c) => {
    const lines = await transcripts.get(OWNER, c.req.param('id'));
    return lines ? c.json(lines) : c.json({ error: 'Not found' }, 404);
  });

  return app;
}
