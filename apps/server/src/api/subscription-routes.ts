import type { SubscriptionSummary } from '@streammyreels/db';
import {
  type CreateSubscription,
  createSubscriptionSchema,
  type Subscription,
  subscriptionSchema,
  updateSubscriptionSchema,
} from '@streammyreels/shared';
import { Hono } from 'hono';
import { log } from '../log.ts';
import { removeVideo } from '../storage/index.ts';
import type { AppOptions } from './app-options.ts';
import { OWNER } from './owner.ts';
import { readJson } from './read-json.ts';

type Source = Omit<CreateSubscription, 'chosen' | 'ignored'>;
type Videos = NonNullable<CreateSubscription['chosen']>;

const toSubscription = (row: SubscriptionSummary): Subscription =>
  subscriptionSchema.parse({
    ...row,
    checkedAt: row.checkedAt?.toISOString() ?? null,
  });

/**
 * Keeps channels and playlists with their videos. The worker looks for new
 * ones in those that are followed.
 */
export function subscriptionRoutes({
  subscriptions,
  store,
  ignored,
  storage,
}: Pick<AppOptions, 'subscriptions' | 'store' | 'ignored' | 'storage'>): Hono {
  const app = new Hono();

  /** Returns nothing if the user follows it already. */
  const follow = async (source: Source) => {
    const row = await subscriptions.add(OWNER, { ...source, followed: true });
    if (row) return row;
    const known = await subscriptions.find(OWNER, source.url);
    if (!known || known.followed) return undefined;
    const { keep } = source;
    await subscriptions.update(OWNER, known.id, { keep, followed: true });
    return known;
  };

  const download = async (source: Source, chosen: Videos, others: Videos) => {
    const row =
      (await subscriptions.add(OWNER, { ...source, followed: false })) ??
      (await subscriptions.find(OWNER, source.url));
    if (!row) return undefined;
    await store.addMany(OWNER, [...chosen, ...others], row.id, 'ignored');
    const links = [...chosen, ...others].map(({ url }) => url);
    await subscriptions.addKnownVideos(row.id, links);
    const wanted = new Set(chosen.map(({ url }) => url));
    const rows = (await store.list(OWNER)).filter(
      (d) => d.subscriptionId === row.id && wanted.has(d.url),
    );
    await ignored.queue(
      OWNER,
      rows.map(({ id }) => id),
    );
    return row;
  };

  app.get('/', async (c) =>
    c.json(
      (await subscriptions.list(OWNER))
        // Databases sort by code, which puts accents and small letters last.
        .sort((a, b) => a.title.localeCompare(b.title))
        .map(toSubscription),
    ),
  );

  app.post('/', async (c) => {
    const {
      chosen,
      ignored: others = [],
      ...source
    } = await readJson(
      c,
      createSubscriptionSchema,
      'Send the link, kind, title and how many videos to keep',
    );
    const row = chosen
      ? await download(source, chosen, others)
      : await follow(source);
    if (!row) return c.json({ error: 'You follow this already' }, 409);
    const all = await subscriptions.list(OWNER);
    const summary = all.find(({ id }) => id === row.id);
    if (!summary) return c.json({ error: 'Not found' }, 404);
    return c.json(toSubscription(summary), 201);
  });

  app.post('/check', async (c) => {
    await readJson(c, updateSubscriptionSchema, 'Send {}');
    await subscriptions.requestCheck(OWNER);
    return c.body(null, 202);
  });

  app.patch('/:id', async (c) => {
    const changes = await readJson(
      c,
      updateSubscriptionSchema,
      'Send how many videos to keep, or what to pause',
    );
    const found = await subscriptions.update(OWNER, c.req.param('id'), changes);
    return found ? c.body(null, 204) : c.json({ error: 'Not found' }, 404);
  });

  app.delete('/:id', async (c) => {
    const removed = await subscriptions.remove(OWNER, c.req.param('id'));
    if (!removed) return c.json({ error: 'Not found' }, 404);
    for (const { storageKey } of removed) {
      if (!storageKey) continue;
      // One file that cannot be deleted must not keep the others.
      await removeVideo(storage, storageKey).catch((error) =>
        log('file not deleted', { storageKey, error: String(error) }),
      );
    }
    return c.body(null, 204);
  });

  return app;
}
