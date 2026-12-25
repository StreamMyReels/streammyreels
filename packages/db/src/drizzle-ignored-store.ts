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

  async add(row: DownloadRow): Promise<string[] | undefined> {
    const { id, ownerId, status, storageKey, replacesId, version } =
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
          isNull(version),
          row.storageKey ? eq(storageKey, row.storageKey) : isNull(storageKey),
        ),
      )
      .returning({ id });
    if (ignored.length === 0) return undefined;
    // A newer version would bring it back.
    const newer = await this.#db
      .delete(this.#tables.downloads)
      .where(eq(replacesId, row.id))
      .returning({ storageKey });
    await this.#db
      .delete(this.#tables.listItems)
      .where(eq(this.#tables.listItems.downloadId, row.id));
    await this.#db
      .delete(this.#tables.transcripts)
      .where(eq(this.#tables.transcripts.downloadId, row.id));
    return [row, ...newer].flatMap((r) => r.storageKey ?? []);
  }

  async queue(ownerId: string, ids: string[]): Promise<boolean> {
    if (ids.length === 0) return false;
    const { ownerId: owner, id, status } = this.#tables.downloads;
    const wanted = and(eq(owner, ownerId), inArray(id, ids));
    await this.#db
      .update(this.#tables.downloads)
      .set({ chosen: true })
      .where(wanted);
    const rows = await this.#db
      .update(this.#tables.downloads)
      .set({ status: 'queued', updatedAt: new Date() })
      .where(and(wanted, eq(status, 'ignored')))
      .returning({ id });
    return rows.length > 0;
  }
}
