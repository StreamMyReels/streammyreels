import { and, asc, eq, inArray, isNull, lt, or, sql } from 'drizzle-orm';
import type { SqliteRemoteDatabase } from 'drizzle-orm/sqlite-proxy';
import type { DownloadRow } from './download-row.ts';
import type * as schema from './sqlite.ts';
import type { VersionStore } from './version-store.ts';

type Tables = Pick<typeof schema, 'downloads' | 'subscriptions'>;

export class DrizzleVersionStore implements VersionStore {
  readonly #db: SqliteRemoteDatabase;
  readonly #tables: Tables;

  constructor(db: SqliteRemoteDatabase, tables: Tables) {
    this.#db = db;
    this.#tables = tables;
  }

  async nextToRecheck(lastCheckBefore: Date): Promise<DownloadRow | undefined> {
    const { status, version, sourceCheckedAt, createdAt, subscriptionId } =
      this.#tables.downloads;
    const { id, followed } = this.#tables.subscriptions;
    const watched = this.#db
      .select({ id })
      .from(this.#tables.subscriptions)
      .where(eq(followed, true));
    const [row] = await this.#db
      .select()
      .from(this.#tables.downloads)
      .where(
        and(
          eq(status, 'done'),
          isNull(version),
          or(isNull(subscriptionId), inArray(subscriptionId, watched)),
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
    const downloads = this.#tables.downloads;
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
    const downloads = this.#tables.downloads;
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
    // The user may have removed it while its source was read.
    const [still] = await this.#db
      .select({ chosen: downloads.chosen })
      .from(downloads)
      .where(
        and(
          eq(downloads.id, old.id),
          eq(downloads.status, 'done'),
          isNull(downloads.version),
        ),
      );
    if (!still) return;
    await this.#db.insert(downloads).values({
      id: crypto.randomUUID(),
      ownerId: old.ownerId,
      url: old.url,
      title: old.title,
      subscriptionId: old.subscriptionId,
      replacesId: old.id,
      chosen: still.chosen,
      createdAt: now,
      updatedAt: now,
    });
  }
}
