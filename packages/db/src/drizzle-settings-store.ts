import {
  type UpdateSettings,
  updateSettingsSchema,
} from '@streammyreels/shared';
import { eq } from 'drizzle-orm';
import type { SqliteRemoteDatabase } from 'drizzle-orm/sqlite-proxy';
import type { SettingsStore } from './settings-store.ts';
import type * as schema from './sqlite.ts';

type Tables = Pick<typeof schema, 'settings'>;

/** Keeps each setting in a row of its own, as JSON. */
export class DrizzleSettingsStore implements SettingsStore {
  readonly #db: SqliteRemoteDatabase;
  readonly #tables: Tables;

  constructor(db: SqliteRemoteDatabase, tables: Tables) {
    this.#db = db;
    this.#tables = tables;
  }

  async get(ownerId: string): Promise<UpdateSettings> {
    const { settings } = this.#tables;
    const rows = await this.#db
      .select()
      .from(settings)
      .where(eq(settings.ownerId, ownerId));
    return updateSettingsSchema.parse(
      Object.fromEntries(rows.map((row) => [row.key, JSON.parse(row.value)])),
    );
  }

  async set(ownerId: string, changes: UpdateSettings): Promise<void> {
    const { settings } = this.#tables;
    for (const [key, change] of Object.entries(changes)) {
      const value = JSON.stringify(change);
      await this.#db
        .insert(settings)
        .values({ ownerId, key, value })
        .onConflictDoUpdate({
          target: [settings.ownerId, settings.key],
          set: { value },
        });
    }
  }
}
