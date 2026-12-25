import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  isNull,
  lt,
  max,
  ne,
  or,
} from 'drizzle-orm';
import type { SqliteRemoteDatabase } from 'drizzle-orm/sqlite-proxy';
import type { DownloadProgress } from './download-progress.ts';
import type { DownloadResult } from './download-result.ts';
import type { DownloadRow } from './download-row.ts';
import type * as schema from './sqlite.ts';
import type { Store } from './store.ts';

/**
 * Queries shared by both databases. They are typed against SQLite; the Postgres
 * tables have the same columns and value types, and the tests run on both.
 */
export class DrizzleStore implements Store {
  readonly #db: SqliteRemoteDatabase;
  readonly #downloads: typeof schema.downloads;
  readonly #listItems: typeof schema.listItems;
  readonly #subscriptions: typeof schema.subscriptions;

  constructor(
    db: SqliteRemoteDatabase,
    tables: Pick<typeof schema, 'downloads' | 'listItems' | 'subscriptions'>,
  ) {
    this.#db = db;
    this.#downloads = tables.downloads;
    this.#listItems = tables.listItems;
    this.#subscriptions = tables.subscriptions;
  }

  async add(ownerId: string, url: string): Promise<DownloadRow> {
    const downloads = this.#downloads;
    const now = new Date();
    const [row] = await this.#db
      .insert(downloads)
      .values({
        id: crypto.randomUUID(),
        ownerId,
        url,
        createdAt: now,
        updatedAt: now,
      })
      .returning();
    if (!row) throw new Error('Insert returned no row');
    return row;
  }

  async addMany(
    ownerId: string,
    videos: { url: string; title: string | null }[],
    subscriptionId: string,
    status: 'queued' | 'ignored' = 'queued',
  ): Promise<void> {
    const downloads = this.#downloads;
    const start = Date.now();
    const fresh = new Map(videos.map((v) => [v.url, v.title]));
    const known = await this.#db
      .select({ url: downloads.url })
      .from(downloads)
      .where(
        and(
          eq(downloads.ownerId, ownerId),
          eq(downloads.subscriptionId, subscriptionId),
          inArray(downloads.url, [...fresh.keys()]),
          isNull(downloads.version),
        ),
      );
    for (const { url } of known) fresh.delete(url);
    // One millisecond apart, so that they are downloaded in this order.
    const rows = [...fresh].map(([url, title], i) => ({
      id: crypto.randomUUID(),
      ownerId,
      url,
      title,
      subscriptionId,
      status,
      createdAt: new Date(start + i),
      updatedAt: new Date(start + i),
    }));
    // A statement takes a limited number of values.
    for (let i = 0; i < rows.length; i += 500) {
      await this.#db.insert(downloads).values(rows.slice(i, i + 500));
    }
  }

  async list(ownerId: string): Promise<DownloadRow[]> {
    const downloads = this.#downloads;
    return await this.#db
      .select()
      .from(downloads)
      .where(eq(downloads.ownerId, ownerId))
      .orderBy(desc(downloads.createdAt));
  }

  async get(ownerId: string, id: string): Promise<DownloadRow | undefined> {
    const downloads = this.#downloads;
    const [row] = await this.#db
      .select()
      .from(downloads)
      .where(this.#owned(ownerId, id));
    return row;
  }

  async remove(ownerId: string, id: string): Promise<DownloadRow | undefined> {
    const downloads = this.#downloads;
    const [row] = await this.#db
      .delete(downloads)
      .where(this.#owned(ownerId, id))
      .returning();
    return row;
  }

  async ignore(ownerId: string, id: string): Promise<void> {
    await this.#db
      .delete(this.#listItems)
      .where(eq(this.#listItems.downloadId, id));
    await this.#db
      .update(this.#downloads)
      .set({
        status: 'ignored',
        progress: 0,
        totalBytes: null,
        secondsLeft: null,
        watchedAt: null,
        replacesId: null,
        sourceCheckedAt: null,
        goneAt: null,
        storageKey: null,
        error: null,
        updatedAt: new Date(),
      })
      .where(this.#owned(ownerId, id));
  }

  async queueIgnored(ownerId: string, ids: string[]): Promise<boolean> {
    if (ids.length === 0) return false;
    const { ownerId: owner, id, status } = this.#downloads;
    const rows = await this.#db
      .update(this.#downloads)
      .set({ status: 'queued', updatedAt: new Date() })
      .where(and(eq(owner, ownerId), inArray(id, ids), eq(status, 'ignored')))
      .returning({ id });
    return rows.length > 0;
  }

  async waitingOwners(): Promise<string[]> {
    const { ownerId, status } = this.#downloads;
    const rows = await this.#db
      .selectDistinct({ ownerId })
      .from(this.#downloads)
      .where(and(eq(status, 'queued'), this.#notPaused()));
    return rows.map((row) => row.ownerId);
  }

  async claim(ownerId: string): Promise<DownloadRow | undefined> {
    const downloads = this.#downloads;
    for (;;) {
      const [next] = await this.#db
        .select({ id: downloads.id })
        .from(downloads)
        .where(
          and(
            eq(downloads.ownerId, ownerId),
            eq(downloads.status, 'queued'),
            this.#notPaused(),
          ),
        )
        .orderBy(asc(downloads.createdAt))
        .limit(1);
      if (!next) return undefined;
      const [row] = await this.#db
        .update(downloads)
        .set({ status: 'running', updatedAt: new Date() })
        .where(and(eq(downloads.id, next.id), eq(downloads.status, 'queued')))
        .returning();
      if (row) return row;
    }
  }

  async listUnnamed(addedBefore: Date): Promise<DownloadRow[]> {
    const { title, status, createdAt } = this.#downloads;
    return await this.#db
      .select()
      .from(this.#downloads)
      .where(
        and(eq(status, 'queued'), isNull(title), lt(createdAt, addedBefore)),
      )
      .orderBy(asc(createdAt));
  }

  async markWatched(ownerId: string, id: string): Promise<boolean> {
    const downloads = this.#downloads;
    const rows = await this.#db
      .update(downloads)
      .set({ watchedAt: new Date() })
      .where(this.#owned(ownerId, id))
      .returning({ id: downloads.id });
    return rows.length > 0;
  }

  async progress(id: string, progress: DownloadProgress): Promise<boolean> {
    const downloads = this.#downloads;
    const rows = await this.#db
      .update(downloads)
      .set({ ...progress, updatedAt: new Date() })
      .where(and(eq(downloads.id, id), ne(downloads.status, 'ignored')))
      .returning({ id: downloads.id });
    return rows.length > 0;
  }

  async finish(id: string, result: DownloadResult): Promise<boolean> {
    const downloads = this.#downloads;
    const rows = await this.#db
      .update(downloads)
      .set({
        ...result,
        ...(result.status === 'done' && { progress: 100 }),
        secondsLeft: null,
        updatedAt: new Date(),
      })
      .where(and(eq(downloads.id, id), ne(downloads.status, 'ignored')))
      .returning();
    const [row] = rows;
    if (row?.replacesId && row.status === 'done') {
      await this.#giveVersion(row, row.replacesId);
    }
    return rows.length > 0;
  }

  async countByStatus(): Promise<
    Partial<Record<DownloadRow['status'], number>>
  > {
    const downloads = this.#downloads;
    const rows = await this.#db
      .select({ status: downloads.status, total: count() })
      .from(downloads)
      .groupBy(downloads.status);
    return Object.fromEntries(rows.map((r) => [r.status, Number(r.total)]));
  }

  async requeueRunning(): Promise<void> {
    const downloads = this.#downloads;
    await this.#db
      .update(downloads)
      .set({ status: 'queued', progress: 0, updatedAt: new Date() })
      .where(eq(downloads.status, 'running'));
  }

  async #giveVersion(latest: DownloadRow, id: string): Promise<void> {
    const downloads = this.#downloads;
    const { ownerId, url, subscriptionId } = latest;
    const [last] = await this.#db
      .select({ version: max(downloads.version) })
      .from(downloads)
      .where(
        and(
          eq(downloads.ownerId, ownerId),
          eq(downloads.url, url),
          // A channel and a single video may hold the same link.
          subscriptionId
            ? eq(downloads.subscriptionId, subscriptionId)
            : isNull(downloads.subscriptionId),
        ),
      );
    await this.#db
      .update(downloads)
      .set({ version: (last?.version ?? 0) + 1 })
      .where(this.#owned(ownerId, id));
  }

  /** Single videos, and those of channels and playlists that are not paused. */
  #notPaused() {
    const { subscriptionId } = this.#downloads;
    const { id, paused } = this.#subscriptions;
    const going = this.#db
      .select({ id })
      .from(this.#subscriptions)
      .where(eq(paused, false));
    return or(isNull(subscriptionId), inArray(subscriptionId, going));
  }

  #owned(ownerId: string, id: string) {
    const { ownerId: owner, id: key } = this.#downloads;
    return and(eq(owner, ownerId), eq(key, id));
  }
}
