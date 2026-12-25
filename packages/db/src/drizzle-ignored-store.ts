import { and, eq, inArray, isNull } from 'drizzle-orm';
import type { SqliteRemoteDatabase } from 'drizzle-orm/sqlite-proxy';
import type { DownloadRow } from './download-row.ts';
import type { IgnoredStore } from './ignored-store.ts';
import type * as schema from './sqlite.ts';

type Tables = Pick<typeof schema, 'downloads' | 'listItems' | 'transcripts'>;

export class DrizzleIgnoredStore implements IgnoredStore {
  readonly #db: SqliteRemoteDatabase;
  readonly #tables: Tables;

  constructor(db: SqliteRemoteDatabase, tables: Tables) {
    this.#db = db;
    this.#tables = tables;
  }

  async add(row: DownloadRow): Promise<boolean> {
    const { id, ownerId, status, storageKey, replacesId } =
      this.#tables.downloads;
    const ignored = await this.#db
      .update(this.#tables.downloads)
      .set({
        status: 'ignored',
        progress: 0,
        totalBytes: null,
        secondsLeft: null,
        watchedAt: null,
        position: 0,
        replacesId: null,
        attempt: null,
        chosen: false,
        sourceCheckedAt: null,
        goneAt: null,
        storageKey: null,
        error: null,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(ownerId, row.ownerId),
          eq(id, row.id),
          eq(status, row.status),
          row.storageKey ? eq(storageKey, row.storageKey) : isNull(storageKey),
        ),
      )
      .returning({ id });
    if (ignored.length === 0) return false;
    // A newer version would bring it back.
    await this.#db.delete(this.#tables.downloads).where(eq(replacesId, row.id));
    await this.#db
      .delete(this.#tables.listItems)
      .where(eq(this.#tables.listItems.downloadId, row.id));
    await this.#db
      .delete(this.#tables.transcripts)
      .where(eq(this.#tables.transcripts.downloadId, row.id));
    return true;
  }

  async queue(ownerId: string, ids: string[]): Promise<boolean> {
    if (ids.length === 0) return false;
    const { ownerId: owner, id, status } = this.#tables.downloads;
    const rows = await this.#db
      .update(this.#tables.downloads)
      .set({ status: 'queued', chosen: true, updatedAt: new Date() })
      .where(and(eq(owner, ownerId), inArray(id, ids), eq(status, 'ignored')))
      .returning({ id });
    return rows.length > 0;
  }
}
