import { and, asc, eq, inArray, notInArray, sql } from 'drizzle-orm';
import type { SqliteRemoteDatabase } from 'drizzle-orm/sqlite-proxy';
import type { ListRow } from './list-row.ts';
import type { ListStore } from './list-store.ts';
import type * as schema from './sqlite.ts';

type Tables = Pick<typeof schema, 'downloads' | 'listItems' | 'lists'>;

export class DrizzleListStore implements ListStore {
  readonly #db: SqliteRemoteDatabase;
  readonly #tables: Tables;

  constructor(db: SqliteRemoteDatabase, tables: Tables) {
    this.#db = db;
    this.#tables = tables;
  }

  async add(ownerId: string, name: string): Promise<ListRow> {
    const row = {
      id: crypto.randomUUID(),
      ownerId,
      name,
      createdAt: new Date(),
    };
    await this.#db.insert(this.#tables.lists).values(row);
    return { ...row, downloadIds: [] };
  }

  async list(ownerId: string): Promise<ListRow[]> {
    const { lists, listItems } = this.#tables;
    const rows = await this.#db
      .select()
      .from(lists)
      .where(eq(lists.ownerId, ownerId))
      .orderBy(asc(lists.createdAt));
    const items = await this.#db
      .select({ listId: listItems.listId, downloadId: listItems.downloadId })
      .from(listItems)
      .innerJoin(lists, eq(lists.id, listItems.listId))
      .where(eq(lists.ownerId, ownerId))
      .orderBy(asc(listItems.position));
    const byList = Map.groupBy(items, (item) => item.listId);
    return rows.map((row) => ({
      ...row,
      downloadIds: (byList.get(row.id) ?? []).map((item) => item.downloadId),
    }));
  }

  async rename(ownerId: string, id: string, name: string): Promise<boolean> {
    const { lists } = this.#tables;
    const rows = await this.#db
      .update(lists)
      .set({ name })
      .where(this.#owned(ownerId, id))
      .returning({ id: lists.id });
    return rows.length > 0;
  }

  async setItems(
    ownerId: string,
    id: string,
    downloadIds: string[],
  ): Promise<boolean> {
    const { downloads, listItems, lists } = this.#tables;
    const [list] = await this.#db
      .select({ id: lists.id })
      .from(lists)
      .where(this.#owned(ownerId, id));
    if (!list) return false;
    const owned = await this.#db
      .select({ id: downloads.id })
      .from(downloads)
      .where(
        and(eq(downloads.ownerId, ownerId), inArray(downloads.id, downloadIds)),
      );
    const ids = new Set(owned.map((row) => row.id));
    const items = downloadIds
      .filter((downloadId) => ids.has(downloadId))
      .map((downloadId, position) => ({ listId: id, downloadId, position }));
    if (items.length > 0) {
      await this.#db
        .insert(listItems)
        .values(items)
        .onConflictDoUpdate({
          target: [listItems.listId, listItems.downloadId],
          set: { position: sql`excluded.position` },
        });
    }
    await this.#db
      .delete(listItems)
      .where(
        and(
          eq(listItems.listId, id),
          notInArray(listItems.downloadId, downloadIds),
        ),
      );
    return true;
  }

  async remove(ownerId: string, id: string): Promise<boolean> {
    const { lists } = this.#tables;
    const rows = await this.#db
      .delete(lists)
      .where(this.#owned(ownerId, id))
      .returning({ id: lists.id });
    return rows.length > 0;
  }

  #owned(ownerId: string, id: string) {
    const { lists } = this.#tables;
    return and(eq(lists.ownerId, ownerId), eq(lists.id, id));
  }
}
