import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/sqlite-proxy';
import { migrate } from 'drizzle-orm/sqlite-proxy/migrator';
import type { Database } from './database.ts';
import { openDatabase } from './open-database.ts';
import * as schema from './sqlite.ts';

/** Opens the database file, applying any new migrations. */
export async function openSqlite(file: string): Promise<Database> {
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
      } catch (cause) {
        sqlite.exec('ROLLBACK');
        if (!String(cause).includes('already exists')) throw cause;
        // Until the first release, a change of the tables starts over.
        throw new Error(
          'The database is from an older development version. Remove it with "make clean", which also deletes the videos.',
          { cause },
        );
      }
    },
    {
      migrationsFolder: fileURLToPath(
        new URL('../migrations/sqlite', import.meta.url),
      ),
    },
  );
  return openDatabase(db, schema, () => sqlite.close());
}
