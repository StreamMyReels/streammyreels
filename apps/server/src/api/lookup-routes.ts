import { createLookupSchema } from '@streammyreels/shared';
import { Hono } from 'hono';
import type { AppOptions } from './app-options.ts';
import { readJson } from './read-json.ts';

const TIMEOUT_MS = 60_000;

/** Tells what a link leads to. */
export function lookupRoutes({ links }: Pick<AppOptions, 'links'>): Hono {
  const app = new Hono();

  app.post('/', async (c) => {
    const { url, wholeList } = await readJson(
      c,
      createLookupSchema,
      'Enter a valid link',
    );
    // Also ends when the user stops waiting.
    const signal = AbortSignal.any([
      c.req.raw.signal,
      AbortSignal.timeout(TIMEOUT_MS),
    ]);
    try {
      return c.json(await links.read(url, signal, { wholeList }));
    } catch (error) {
      return c.json({ error: (error as Error).message }, 422);
    }
  });

  return app;
}
