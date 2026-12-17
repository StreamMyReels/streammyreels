import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

function migrationSql(dialect: string): string {
  const dir = new URL(`../migrations/${dialect}/`, import.meta.url);
  return readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((f) => readFileSync(new URL(f, dir), 'utf8'))
    .join('\n');
}

const names = (rows: unknown[]) =>
  rows.map((r) => {
    const { t, c } = r as { t: string; c: string };
    return `${t}.${c}`;
  });

test('both dialects migrate to the same tables and columns', async () => {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(migrationSql('sqlite'));
  const a = sqlite
    .prepare(
      `select m.name t, c.name c from sqlite_master m, pragma_table_info(m.name) c
       where m.type = 'table'`,
    )
    .all();

  const pg = new PGlite();
  await pg.exec(migrationSql('postgres'));
  const b = await pg.query(
    `select table_name t, column_name c from information_schema.columns
     where table_schema = 'public'`,
  );
  await pg.close();

  assert.ok(a.length > 0);
  assert.deepEqual(names(a).sort(), names(b.rows).sort());
});
