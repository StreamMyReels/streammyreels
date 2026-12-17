import type { SubscriptionSummary } from '@streammyreels/db';
import {
  createSubscriptionSchema,
  type Subscription,
  subscriptionSchema,
  updateSubscriptionSchema,
} from '@streammyreels/shared';
import { Hono } from 'hono';
import type { AppOptions } from './app-options.ts';
import { OWNER } from './owner.ts';
import { readJson } from './read-json.ts';

const toSubscription = (row: SubscriptionSummary): Subscription =>
  subscriptionSchema.parse({
    ...row,
    checkedAt: row.checkedAt?.toISOString() ?? null,
  });

/** Follows channels and playlists. The worker looks for their videos. */
export function subscriptionRoutes({
  subscriptions,
}: Pick<AppOptions, 'subscriptions'>): Hono {
  const app = new Hono();

  app.get('/', async (c) =>
    c.json(
      (await subscriptions.list(OWNER))
        // Databases sort by code, which puts accents and small letters last.
        .sort((a, b) => a.title.localeCompare(b.title))
        .map(toSubscription),
    ),
  );

  app.post('/', async (c) => {
    const body = await readJson(
      c,
      createSubscriptionSchema,
      'Send the link, kind, title and how many videos to keep',
    );
    const row = await subscriptions.add(OWNER, body);
    if (!row) return c.json({ error: 'You follow this already' }, 409);
    return c.json(toSubscription({ ...row, downloaded: 0, unwatched: 0 }), 201);
  });

  app.post('/check', async (c) => {
    await readJson(c, updateSubscriptionSchema.partial(), 'Send {}');
    await subscriptions.requestCheck(OWNER);
    return c.body(null, 202);
  });

  app.patch('/:id', async (c) => {
    const { keep } = await readJson(
      c,
      updateSubscriptionSchema,
      'Send how many videos to keep',
    );
    const found = await subscriptions.setKeep(OWNER, c.req.param('id'), keep);
    return found ? c.body(null, 204) : c.json({ error: 'Not found' }, 404);
  });

  app.delete('/:id', async (c) =>
    (await subscriptions.remove(OWNER, c.req.param('id')))
      ? c.body(null, 204)
      : c.json({ error: 'Not found' }, 404),
  );

  return app;
}
