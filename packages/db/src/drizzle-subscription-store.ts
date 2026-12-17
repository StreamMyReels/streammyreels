import type { CreateSubscription } from '@streammyreels/shared';
import {
  and,
  asc,
  count,
  eq,
  getTableColumns,
  isNull,
  lt,
  or,
  sql,
} from 'drizzle-orm';
import type { SqliteRemoteDatabase } from 'drizzle-orm/sqlite-proxy';
import type { DownloadRow } from './download-row.ts';
import type * as schema from './sqlite.ts';
import type { SubscriptionRow } from './subscription-row.ts';
import type { SubscriptionStore } from './subscription-store.ts';
import type { SubscriptionSummary } from './subscription-summary.ts';

type Tables = Pick<
  typeof schema,
  'downloads' | 'listItems' | 'subscriptions' | 'subscriptionVideos'
>;

export class DrizzleSubscriptionStore implements SubscriptionStore {
  readonly #db: SqliteRemoteDatabase;
  readonly #tables: Tables;

  constructor(db: SqliteRemoteDatabase, tables: Tables) {
    this.#db = db;
    this.#tables = tables;
  }

  async add(
    ownerId: string,
    subscription: CreateSubscription,
  ): Promise<SubscriptionRow | undefined> {
    const [row] = await this.#db
      .insert(this.#tables.subscriptions)
      .values({
        ...subscription,
        id: crypto.randomUUID(),
        ownerId,
        createdAt: new Date(),
      })
      .onConflictDoNothing()
      .returning();
    return row;
  }

  async list(ownerId: string): Promise<SubscriptionSummary[]> {
    const { downloads, subscriptions, subscriptionVideos } = this.#tables;
    const rows = await this.#db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.ownerId, ownerId))
      .orderBy(asc(subscriptions.title));
    // By link, so that videos which were in the library before count too.
    const counts = await this.#db
      .select({
        id: subscriptionVideos.subscriptionId,
        downloaded: count(),
        unwatched: sql<number>`sum(case when ${downloads.watchedAt} is null then 1 else 0 end)`,
      })
      .from(subscriptionVideos)
      .innerJoin(
        downloads,
        and(
          eq(downloads.url, subscriptionVideos.url),
          eq(downloads.ownerId, ownerId),
          eq(downloads.status, 'done'),
          isNull(downloads.version),
        ),
      )
      .groupBy(subscriptionVideos.subscriptionId);
    const byId = new Map(counts.map((row) => [row.id, row]));
    return rows.map((row) => {
      const downloaded = Number(byId.get(row.id)?.downloaded ?? 0);
      const unwatched = Number(byId.get(row.id)?.unwatched ?? 0);
      // The library may have more: videos in lists, or gone from the site.
      const videos = Math.max(row.videos, downloaded);
      return { ...row, videos, downloaded, unwatched };
    });
  }

  async setKeep(
    ownerId: string,
    id: string,
    keep: number | null,
  ): Promise<boolean> {
    const { subscriptions } = this.#tables;
    const rows = await this.#db
      .update(subscriptions)
      .set({ keep, checkedAt: null })
      .where(this.#owned(ownerId, id))
      .returning({ id: subscriptions.id });
    return rows.length > 0;
  }

  async remove(ownerId: string, id: string): Promise<boolean> {
    const { subscriptions } = this.#tables;
    const rows = await this.#db
      .delete(subscriptions)
      .where(this.#owned(ownerId, id))
      .returning({ id: subscriptions.id });
    return rows.length > 0;
  }

  async requestCheck(ownerId: string): Promise<void> {
    const { subscriptions } = this.#tables;
    await this.#db
      .update(subscriptions)
      .set({ checkedAt: null })
      .where(eq(subscriptions.ownerId, ownerId));
  }

  async owners(): Promise<string[]> {
    const { subscriptions } = this.#tables;
    const rows = await this.#db
      .selectDistinct({ ownerId: subscriptions.ownerId })
      .from(subscriptions);
    return rows.map((row) => row.ownerId);
  }

  async nextDue(
    ownerId: string,
    lastCheckBefore: Date,
  ): Promise<SubscriptionRow | undefined> {
    const { subscriptions } = this.#tables;
    const { checkedAt, createdAt } = subscriptions;
    const due = or(isNull(checkedAt), lt(checkedAt, lastCheckBefore));
    const [row] = await this.#db
      .select()
      .from(subscriptions)
      .where(and(eq(subscriptions.ownerId, ownerId), due))
      // The databases disagree on where null sorts.
      .orderBy(
        sql`case when ${checkedAt} is null then 0 else 1 end`,
        asc(checkedAt),
        asc(createdAt),
      )
      .limit(1);
    return row;
  }

  async finishCheck(
    id: string,
    result: { videos: number } | { error: string },
  ): Promise<void> {
    const { subscriptions } = this.#tables;
    await this.#db
      .update(subscriptions)
      .set({ error: null, ...result, checkedAt: new Date() })
      .where(eq(subscriptions.id, id));
  }

  async knownVideos(id: string): Promise<Set<string>> {
    const { subscriptionVideos } = this.#tables;
    const rows = await this.#db
      .select({ url: subscriptionVideos.url })
      .from(subscriptionVideos)
      .where(eq(subscriptionVideos.subscriptionId, id));
    return new Set(rows.map((row) => row.url));
  }

  async addKnownVideos(id: string, urls: string[]): Promise<void> {
    if (urls.length === 0) return;
    await this.#db
      .insert(this.#tables.subscriptionVideos)
      .values(urls.map((url) => ({ subscriptionId: id, url })))
      .onConflictDoNothing();
  }

  async forgetVideo(id: string, url: string): Promise<void> {
    const { subscriptionVideos } = this.#tables;
    await this.#db
      .delete(subscriptionVideos)
      .where(
        and(
          eq(subscriptionVideos.subscriptionId, id),
          eq(subscriptionVideos.url, url),
        ),
      );
  }

  async looseDownloads(id: string): Promise<DownloadRow[]> {
    const { downloads, listItems } = this.#tables;
    return await this.#db
      .select(getTableColumns(downloads))
      .from(downloads)
      .leftJoin(listItems, eq(listItems.downloadId, downloads.id))
      .where(
        and(
          eq(downloads.subscriptionId, id),
          isNull(listItems.listId),
          isNull(downloads.version),
          isNull(downloads.goneAt),
        ),
      );
  }

  #owned(ownerId: string, id: string) {
    const { subscriptions } = this.#tables;
    return and(eq(subscriptions.ownerId, ownerId), eq(subscriptions.id, id));
  }
}
