import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/sqlite-proxy';
import { migrate } from 'drizzle-orm/sqlite-proxy/migrator';
import { DrizzleStore } from './drizzle-store.ts';
import * as schema from './sqlite.ts';
import type { Store } from './store.ts';

/** Opens the database file, applying any new migrations. */
export async function openSqlite(
  file: string,
): Promise<{ store: Store; close: () => void }> {
  const sqlite = new DatabaseSync(file);
  sqlite.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');

  const db = drizzle(async (sql, params, method) => {
    const statement = sqlite.prepare(sql);
    if (method === 'run') {
      statement.run(...(params as SQLInputValue[]));
      return { rows: [] };
    }
    statement.setReturnArrays(true);
    const rows = statement.all(...(params as SQLInputValue[])) as unknown[];
    return { rows: method === 'get' ? (rows[0] as unknown[]) : rows };
  });

  await migrate(
    db,
    async (queries) => {
      sqlite.exec('BEGIN');
      try {
        for (const query of queries) sqlite.exec(query);
        sqlite.exec('COMMIT');
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
    {
      migrationsFolder: fileURLToPath(
        new URL('../migrations/sqlite', import.meta.url),
      ),
    },
  );
  return { store: new DrizzleStore(db, schema), close: () => sqlite.close() };
}
