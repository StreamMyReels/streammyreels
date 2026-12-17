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
  or,
  sql,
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

  constructor(
    db: SqliteRemoteDatabase,
    { downloads }: Pick<typeof schema, 'downloads'>,
  ) {
    this.#db = db;
    this.#downloads = downloads;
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
    subscriptionId?: string,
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
      subscriptionId: subscriptionId ?? null,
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

  async claim(): Promise<DownloadRow | undefined> {
    const downloads = this.#downloads;
    for (;;) {
      const [next] = await this.#db
        .select({ id: downloads.id })
        .from(downloads)
        .where(eq(downloads.status, 'queued'))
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
      .where(eq(downloads.id, id))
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
      .where(eq(downloads.id, id))
      .returning();
    const [row] = rows;
    if (row?.replacesId && row.status === 'done') {
      await this.#giveVersion(row.ownerId, row.url, row.replacesId);
    }
    return rows.length > 0;
  }

  async nextToRecheck(lastCheckBefore: Date): Promise<DownloadRow | undefined> {
    const { status, version, sourceCheckedAt, createdAt } = this.#downloads;
    const [row] = await this.#db
      .select()
      .from(this.#downloads)
      .where(
        and(
          eq(status, 'done'),
          isNull(version),
          or(
            lt(sourceCheckedAt, lastCheckBefore),
            and(isNull(sourceCheckedAt), lt(createdAt, lastCheckBefore)),
          ),
        ),
      )
      .orderBy(
        sql`case when ${sourceCheckedAt} is null then 0 else 1 end`,
        asc(sourceCheckedAt),
        asc(createdAt),
      )
      .limit(1);
    return row;
  }

  async finishRecheck(row: DownloadRow, gone?: boolean): Promise<void> {
    const downloads = this.#downloads;
    const now = new Date();
    await this.#db
      .update(downloads)
      .set({
        sourceCheckedAt: now,
        ...(gone !== undefined && {
          goneAt: gone ? (row.goneAt ?? now) : null,
        }),
      })
      .where(eq(downloads.id, row.id));
  }

  async addVersion(old: DownloadRow): Promise<void> {
    const downloads = this.#downloads;
    const now = new Date();
    const retried = await this.#db
      .select({ id: downloads.id })
      .from(downloads)
      .where(eq(downloads.replacesId, old.id));
    if (retried.length > 0) {
      await this.#db
        .update(downloads)
        .set({ status: 'queued', error: null, progress: 0, updatedAt: now })
        .where(
          and(eq(downloads.replacesId, old.id), eq(downloads.status, 'failed')),
        );
      return;
    }
    await this.#db.insert(downloads).values({
      id: crypto.randomUUID(),
      ownerId: old.ownerId,
      url: old.url,
      title: old.title,
      subscriptionId: old.subscriptionId,
      replacesId: old.id,
      createdAt: now,
      updatedAt: now,
    });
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

  async #giveVersion(ownerId: string, url: string, id: string): Promise<void> {
    const downloads = this.#downloads;
    const [last] = await this.#db
      .select({ version: max(downloads.version) })
      .from(downloads)
      .where(and(eq(downloads.ownerId, ownerId), eq(downloads.url, url)));
    await this.#db
      .update(downloads)
      .set({ version: (last?.version ?? 0) + 1 })
      .where(this.#owned(ownerId, id));
  }

  #owned(ownerId: string, id: string) {
    const { ownerId: owner, id: key } = this.#downloads;
    return and(eq(owner, ownerId), eq(key, id));
  }
}
