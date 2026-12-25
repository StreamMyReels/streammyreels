import assert from 'node:assert/strict';
import { type TestContext, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import type { Database } from '../src/database.ts';
import { openDatabase } from '../src/open-database.ts';
import { openSqlite } from '../src/open-sqlite.ts';
import * as postgres from '../src/postgres.ts';

async function openPostgres(): Promise<Database> {
  const client = new PGlite();
  const db = drizzle(client);
  await migrate(db, {
    migrationsFolder: fileURLToPath(
      new URL('../migrations/postgres', import.meta.url),
    ),
  });
  // The query builders match at run time; only their types differ.
  type Args = Parameters<typeof openDatabase>;
  const [queries, tables] = [db, postgres] as unknown as [Args[0], Args[1]];
  return openDatabase(queries, tables, () => void client.close());
}

const databases = {
  sqlite: () => openSqlite(':memory:'),
  postgres: openPostgres,
};

for (const [name, open] of Object.entries(databases)) {
  const withStore =
    (run: (store: Database['store'], db: Database) => Promise<void>) =>
    async (t: TestContext) => {
      const db = await open();
      t.after(db.close);
      await run(db.store, db);
    };

  test(
    `${name}: a download goes from queued to done`,
    withStore(async (store) => {
      const { id } = await store.add('a', 'https://example.com/1');
      const claimed = await store.claim('a');
      assert.equal(claimed?.id, id);
      assert.equal(claimed?.status, 'running');
      assert.equal(await store.claim('a'), undefined);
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
      assert.deepEqual(await store.remove('a', id), []);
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
        Array.from({ length: 6 }, () => store.claim('a')),
      );
      const ids = rows.flatMap((r) => (r ? [r.id] : []));
      assert.equal(ids.length, 4);
      assert.equal(new Set(ids).size, 4);
      assert.deepEqual(await store.countByStatus(), { running: 4 });
      await store.requeueRunning();
      assert.ok(await store.claim('a'));
    }),
  );

  test(
    `${name}: lists keep their order and only hold the owner's videos`,
    withStore(async (store, { lists }) => {
      const one = await store.add('a', 'https://e.com/1');
      const two = await store.add('a', 'https://e.com/2');
      const other = await store.add('b', 'https://e.com/3');
      const { id } = await lists.add('a', 'Travel');
      const items = async () => (await lists.list('a'))[0]?.downloadIds;
      await lists.setItems('a', id, [one.id, other.id, two.id]);
      assert.deepEqual(await items(), [one.id, two.id]);
      await lists.setItems('a', id, [two.id, one.id]);
      assert.deepEqual(await items(), [two.id, one.id]);
      await store.remove('a', two.id);
      assert.deepEqual(await items(), [one.id]);
      await lists.setItems('a', id, []);
      assert.deepEqual(await items(), []);
      assert.equal(await lists.setItems('b', id, []), false);
      assert.equal(await lists.rename('b', id, 'x'), false);
      assert.equal(await lists.remove('b', id), false);
      assert.equal(await lists.remove('a', id), true);
      assert.deepEqual(await lists.list('a'), []);
    }),
  );

  test(
    `${name}: a subscription counts its videos and takes them along`,
    withStore(async (store, { lists, subscriptions, watching }) => {
      const url = 'https://e.com/list';
      const follow = {
        url,
        kind: 'playlist',
        title: 'P',
        keep: null,
        followed: true,
      } as const;
      const row = await subscriptions.add('a', follow);
      assert.ok(row);
      assert.equal(await subscriptions.add('a', follow), undefined);
      assert.equal((await subscriptions.nextDue('a', new Date(0)))?.id, row.id);

      const urls = ['https://e.com/1', 'https://e.com/2'];
      await store.add('a', 'https://e.com/1');
      const videos = urls.map((u) => ({ url: u, title: 'T' }));
      await store.addMany('a', videos, row.id);
      await subscriptions.addKnownVideos(row.id, urls);
      await subscriptions.finishCheck(row, null);
      assert.equal(await subscriptions.nextDue('a', new Date(0)), undefined);
      assert.deepEqual(await subscriptions.knownVideos(row.id), new Set(urls));
      const all = await store.list('a');
      assert.equal(all.length, 3);
      const downloads = all.filter((d) => d.subscriptionId);
      assert.equal(downloads.length, 2);
      for (const { id } of downloads) {
        const done = { status: 'done', title: 'T', storageKey: 'k' } as const;
        await store.finish(id, done);
      }
      const [first] = downloads;
      assert.ok(first);
      assert.equal(await watching.markWatched('a', first.id), true);
      assert.equal(await watching.markWatched('b', first.id), false);
      const [summary] = await subscriptions.list('a');
      assert.equal(summary?.videos, 2);
      assert.equal(summary?.downloaded, 2);
      assert.equal(summary?.unwatched, 1);

      const loose = await subscriptions.looseDownloads(row.id);
      assert.equal(loose.length, 2);
      const list = await lists.add('a', 'Keep');
      const ids = loose.map((d) => d.id);
      await lists.setItems('a', list.id, ids);
      assert.deepEqual(await subscriptions.looseDownloads(row.id), []);

      assert.equal(await subscriptions.remove('b', row.id), undefined);
      assert.equal((await store.list('a')).length, 3);
      assert.equal((await subscriptions.remove('a', row.id))?.length, 2);
      assert.equal((await store.list('a')).length, 1);
    }),
  );

  test(
    `${name}: an older try cannot touch a video that was asked for again`,
    withStore(async (store, { ignored, subscriptions }) => {
      const source = { url: 'https://e.com/l', kind: 'playlist' } as const;
      const more = { title: 'L', keep: 1, followed: true };
      const row = await subscriptions.add('a', { ...source, ...more });
      assert.ok(row);
      const videos = [{ url: 'https://e.com/1', title: null }];
      await store.addMany('a', videos, row.id);
      const first = await store.claim('a');
      assert.ok(first);
      assert.deepEqual(await ignored.add(first), []);
      assert.equal(await ignored.add(first), undefined);
      assert.equal(await ignored.queue('a', [first.id]), true);
      const done = { status: 'done', title: 'T', storageKey: 'k' } as const;
      assert.equal(await store.finish(first.id, done, first.attempt), false);
      const second = await store.claim('a');
      assert.equal(second?.id, first.id);
      const { attempt } = first;
      assert.equal(await store.progress(first.id, {}, attempt), false);
      assert.equal(await store.finish(first.id, done, second?.attempt), true);
      // The user asked for it, so newer videos do not push it out.
      assert.deepEqual(await subscriptions.looseDownloads(row.id), []);
    }),
  );

  test(
    `${name}: removing a video also stops its next version`,
    withStore(async (store, { ignored, versions, watching, transcripts }) => {
      const { id } = await store.add('a', 'https://e.com/1');
      await store.finish(id, { status: 'done', title: 'T', storageKey: 'k' });
      const old = await store.get('a', id);
      assert.ok(old);
      await versions.addVersion(old);
      assert.equal((await store.list('a')).length, 2);
      assert.deepEqual(await ignored.add(old), ['k']);
      await versions.addVersion(old);
      assert.equal((await store.list('a')).length, 1);
      // Nor does what the player and the worker still send bring anything back.
      assert.equal(await watching.savePosition('a', id, 9), false);
      await transcripts.save(old, [{ start: 0, text: 'late' }]);
      assert.equal(await transcripts.get('a', id), undefined);
    }),
  );

  test(
    `${name}: a deleted single video does not come back`,
    withStore(async (store, { versions }) => {
      const { id } = await store.add('a', 'https://e.com/1');
      const done = { status: 'done', title: 'T' } as const;
      await store.finish(id, { ...done, storageKey: 'old' });
      const row = await store.get('a', id);
      assert.ok(row);
      await versions.addVersion(row);
      const next = (await store.list('a')).find((r) => r.id !== id);
      assert.ok(next);
      assert.deepEqual(await store.remove('a', id), ['old']);
      assert.deepEqual(await store.list('a'), []);
      // A version that is already there does not go with the one before it.
      const first = await store.add('a', 'https://e.com/2');
      await store.finish(first.id, { ...done, storageKey: 'v1' });
      const before = await store.get('a', first.id);
      assert.ok(before);
      await versions.addVersion(before);
      const second = (await store.list('a')).find((r) => r.id !== first.id);
      assert.ok(second);
      await store.finish(second.id, { ...done, storageKey: 'v2' });
      assert.deepEqual(await store.remove('a', first.id), ['v1']);
      assert.deepEqual(
        (await store.list('a')).map((r) => r.id),
        [second.id],
      );
    }),
  );

  test(
    `${name}: a change during a check asks for another one`,
    withStore(async (_, { subscriptions }) => {
      const source = { url: 'https://e.com/l', kind: 'channel' } as const;
      const more = { title: 'L', keep: 1, followed: true };
      const row = await subscriptions.add('a', { ...source, ...more });
      assert.ok(row);
      assert.equal(await subscriptions.isCurrent(row), true);
      await subscriptions.update('a', row.id, { keep: 5 });
      assert.equal(await subscriptions.isCurrent(row), false);
      await subscriptions.finishCheck(row, null);
      const due = await subscriptions.nextDue('a', new Date(0));
      assert.equal(due?.keep, 5);
    }),
  );
}
