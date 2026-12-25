import type { UpdateSubscription } from '@streammyreels/shared';
import {
  and,
  asc,
  eq,
  getTableColumns,
  isNull,
  lt,
  ne,
  or,
  type SQL,
  sql,
} from 'drizzle-orm';
import type { SqliteRemoteDatabase } from 'drizzle-orm/sqlite-proxy';
import type { DownloadRow } from './download-row.ts';
import type { NewSubscription } from './new-subscription.ts';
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
    subscription: NewSubscription,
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

  async find(
    ownerId: string,
    url: string,
  ): Promise<SubscriptionRow | undefined> {
    const { subscriptions } = this.#tables;
    const [row] = await this.#db
      .select()
      .from(subscriptions)
      .where(
        and(eq(subscriptions.ownerId, ownerId), eq(subscriptions.url, url)),
      );
    return row;
  }

  async list(ownerId: string): Promise<SubscriptionSummary[]> {
    const { downloads, subscriptions } = this.#tables;
    const rows = await this.#db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.ownerId, ownerId))
      .orderBy(asc(subscriptions.title));
    const { url, status, watchedAt, version, subscriptionId } = downloads;
    const done = sql`${status} = 'done'`;
    // By link: while a video is replaced, the old one has no number yet.
    const links = (which: SQL) =>
      sql<number>`count(distinct case when ${which} then ${url} end)`;
    const counts = await this.#db
      .select({
        id: subscriptionId,
        videos: links(sql`${status} <> 'ignored'`),
        ignored: links(sql`${status} = 'ignored'`),
        downloaded: links(done),
        unwatched: links(sql`${done} and ${watchedAt} is null`),
      })
      .from(downloads)
      .where(and(eq(downloads.ownerId, ownerId), isNull(version)))
      .groupBy(subscriptionId);
    const byId = new Map(counts.map((row) => [row.id, row]));
    return rows.map((row) => {
      const found = byId.get(row.id);
      return {
        ...row,
        videos: Number(found?.videos ?? 0),
        ignored: Number(found?.ignored ?? 0),
        downloaded: Number(found?.downloaded ?? 0),
        unwatched: Number(found?.unwatched ?? 0),
      };
    });
  }

  async update(
    ownerId: string,
    id: string,
    changes: UpdateSubscription,
  ): Promise<boolean> {
    const { subscriptions } = this.#tables;
    const rows = await this.#db
      .update(subscriptions)
      .set({
        ...changes,
        // Nobody would look again whether it still fails.
        ...(changes.followed === false && { error: null }),
        checkedAt: null,
        revision: sql`${subscriptions.revision} + 1`,
      })
      .where(this.#owned(ownerId, id))
      .returning({ id: subscriptions.id });
    return rows.length > 0;
  }

  async remove(
    ownerId: string,
    id: string,
  ): Promise<DownloadRow[] | undefined> {
    const { downloads, subscriptions } = this.#tables;
    const removed = await this.#db
      .delete(downloads)
      .where(
        and(eq(downloads.ownerId, ownerId), eq(downloads.subscriptionId, id)),
      )
      .returning();
    // This also takes what was added just now, which has no file yet.
    const rows = await this.#db
      .delete(subscriptions)
      .where(this.#owned(ownerId, id))
      .returning({ id: subscriptions.id });
    return rows.length > 0 ? removed : undefined;
  }

  async requestCheck(ownerId: string): Promise<void> {
    const { subscriptions } = this.#tables;
    await this.#db
      .update(subscriptions)
      .set({ checkedAt: null, revision: sql`${subscriptions.revision} + 1` })
      .where(eq(subscriptions.ownerId, ownerId));
  }

  async owners(): Promise<string[]> {
    const { subscriptions } = this.#tables;
    const rows = await this.#db
      .selectDistinct({ ownerId: subscriptions.ownerId })
      .from(subscriptions)
      .where(eq(subscriptions.followed, true));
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
      .where(
        and(
          eq(subscriptions.ownerId, ownerId),
          eq(subscriptions.followed, true),
          due,
        ),
      )
      // The databases disagree on where null sorts.
      .orderBy(
        sql`case when ${checkedAt} is null then 0 else 1 end`,
        asc(checkedAt),
        asc(createdAt),
      )
      .limit(1);
    return row;
  }

  async isCurrent({ id, revision }: SubscriptionRow): Promise<boolean> {
    const { subscriptions } = this.#tables;
    const rows = await this.#db
      .select({ id: subscriptions.id })
      .from(subscriptions)
      .where(
        and(eq(subscriptions.id, id), eq(subscriptions.revision, revision)),
      );
    return rows.length > 0;
  }

  async finishCheck(
    { id, revision }: SubscriptionRow,
    error: string | null,
  ): Promise<void> {
    const { subscriptions } = this.#tables;
    await this.#db
      .update(subscriptions)
      .set({ error, checkedAt: new Date() })
      .where(
        and(eq(subscriptions.id, id), eq(subscriptions.revision, revision)),
      );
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
    // A statement takes a limited number of values.
    for (let i = 0; i < urls.length; i += 5000) {
      const part = urls.slice(i, i + 5000);
      await this.#db
        .insert(this.#tables.subscriptionVideos)
        .values(part.map((url) => ({ subscriptionId: id, url })))
        .onConflictDoNothing();
    }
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
          eq(downloads.chosen, false),
          ne(downloads.status, 'ignored'),
        ),
      );
  }

  #owned(ownerId: string, id: string) {
    const { subscriptions } = this.#tables;
    return and(eq(subscriptions.ownerId, ownerId), eq(subscriptions.id, id));
  }
}
