import assert from 'node:assert/strict';
import { type TestContext, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { DrizzleStore } from '../src/drizzle-store.ts';
import { openSqlite } from '../src/open-sqlite.ts';
import * as postgres from '../src/postgres.ts';
import type { Store } from '../src/store.ts';

async function openPostgres(): Promise<{ store: Store; close: () => void }> {
  const client = new PGlite();
  const db = drizzle(client);
  await migrate(db, {
    migrationsFolder: fileURLToPath(
      new URL('../migrations/postgres', import.meta.url),
    ),
  });
  // The query builders match at run time; only their types differ.
  const args = [db, postgres] as unknown as ConstructorParameters<
    typeof DrizzleStore
  >;
  return { store: new DrizzleStore(...args), close: () => void client.close() };
}

const databases = {
  sqlite: () => openSqlite(':memory:'),
  postgres: openPostgres,
};

for (const [name, open] of Object.entries(databases)) {
  const withStore =
    (run: (store: Store) => Promise<void>) => async (t: TestContext) => {
      const { store, close } = await open();
      t.after(close);
      await run(store);
    };

  test(
    `${name}: a download goes from queued to done`,
    withStore(async (store) => {
      const { id } = await store.add('a', 'https://example.com/1');
      const claimed = await store.claim();
      assert.equal(claimed?.id, id);
      assert.equal(claimed?.status, 'running');
      assert.equal(await store.claim(), undefined);
      const done = { status: 'done', title: 'T', storageKey: 'k' } as const;
      assert.equal(await store.finish(id, done), true);
      const [row] = await store.list('a');
      assert.equal(row?.title, 'T');
      assert.ok(row?.createdAt instanceof Date);
    }),
  );

  test(
    `${name}: owners cannot see or remove each other's downloads`,
    withStore(async (store) => {
      const { id } = await store.add('a', 'https://example.com/1');
      assert.deepEqual(await store.list('b'), []);
      assert.equal(await store.get('b', id), undefined);
      assert.equal(await store.remove('b', id), undefined);
      assert.equal((await store.remove('a', id))?.id, id);
      assert.equal(
        await store.finish(id, { status: 'failed', error: 'x' }),
        false,
      );
    }),
  );

  test(
    `${name}: concurrent claims never take the same download`,
    withStore(async (store) => {
      for (let i = 0; i < 4; i++) await store.add('a', `https://e.com/${i}`);
      const rows = await Promise.all(
        Array.from({ length: 6 }, () => store.claim()),
      );
      const ids = rows.flatMap((r) => (r ? [r.id] : []));
      assert.equal(ids.length, 4);
      assert.equal(new Set(ids).size, 4);
      assert.deepEqual(await store.countByStatus(), { running: 4 });
      await store.requeueRunning();
      assert.ok(await store.claim());
    }),
  );
}
