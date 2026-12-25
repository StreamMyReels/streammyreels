import { searchQuerySchema } from '@streammyreels/shared';
import { Hono } from 'hono';
import type { AppOptions } from './app-options.ts';
import { OWNER } from './owner.ts';

/** Finds videos by what is said in them. */
export function searchRoutes({
  transcripts,
}: Pick<AppOptions, 'transcripts'>): Hono {
  const app = new Hono();

  app.get('/', async (c) => {
    const query = searchQuerySchema.safeParse(c.req.query());
    return query.success
      ? c.json(await transcripts.search(OWNER, query.data.q))
      : c.json({ error: 'Enter at least 2 letters' }, 400);
  });

  return app;
}
