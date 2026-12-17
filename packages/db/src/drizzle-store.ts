import { and, asc, count, desc, eq } from 'drizzle-orm';
import type { SqliteRemoteDatabase } from 'drizzle-orm/sqlite-proxy';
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

  async finish(id: string, result: DownloadResult): Promise<boolean> {
    const downloads = this.#downloads;
    const rows = await this.#db
      .update(downloads)
      .set({ ...result, updatedAt: new Date() })
      .where(eq(downloads.id, id))
      .returning({ id: downloads.id });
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
      .set({ status: 'queued', updatedAt: new Date() })
      .where(eq(downloads.status, 'running'));
  }

  #owned(ownerId: string, id: string) {
    const { ownerId: owner, id: key } = this.#downloads;
    return and(eq(owner, ownerId), eq(key, id));
  }
}
