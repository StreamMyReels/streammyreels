import { and, eq } from 'drizzle-orm';
import type { SqliteRemoteDatabase } from 'drizzle-orm/sqlite-proxy';
import type { DownloadRow } from './download-row.ts';
import type * as schema from './sqlite.ts';
import type { WatchStore } from './watch-store.ts';

export class DrizzleWatchStore implements WatchStore {
  readonly #db: SqliteRemoteDatabase;
  readonly #downloads: typeof schema.downloads;

  constructor(
    db: SqliteRemoteDatabase,
    tables: Pick<typeof schema, 'downloads'>,
  ) {
    this.#db = db;
    this.#downloads = tables.downloads;
  }

  markWatched(ownerId: string, id: string): Promise<boolean> {
    return this.#set(ownerId, id, { watchedAt: new Date() });
  }

  savePosition(ownerId: string, id: string, seconds: number): Promise<boolean> {
    return this.#set(ownerId, id, { position: seconds });
  }

  async #set(
    ownerId: string,
    id: string,
    changes: Partial<DownloadRow>,
  ): Promise<boolean> {
    const downloads = this.#downloads;
    const rows = await this.#db
      .update(downloads)
      .set(changes)
      .where(
        and(
          eq(downloads.ownerId, ownerId),
          eq(downloads.id, id),
          // A player may still send where it was when the video is removed.
          eq(downloads.status, 'done'),
        ),
      )
      .returning({ id: downloads.id });
    return rows.length > 0;
  }
}
