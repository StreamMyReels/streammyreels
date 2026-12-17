import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type TestContext, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { openSqlite } from '@streammyreels/db';
import { downloadSchema, healthSchema } from '@streammyreels/shared';
import { createApp } from '../src/api/index.ts';
import { parseRange } from '../src/api/parse-range.ts';
import { loadConfig } from '../src/config.ts';
import type { Downloader } from '../src/download/downloader.ts';
import { Worker } from '../src/download/index.ts';
import { LocalStorage } from '../src/storage/index.ts';

const fakeDownload: Downloader['download'] = async (url, folder) => {
  if (url.includes('bad')) throw new Error('ERROR: no video');
  const file = join(folder, 'video.mp4');
  await writeFile(file, url.includes('sound') ? 'sound' : '0123456789');
  return { title: 'A title', file };
};

async function setup(t: TestContext, download = fakeDownload) {
  const dir = await mkdtemp(join(tmpdir(), 'streammyreels-'));
  const { store, close } = await openSqlite(join(dir, 'test.db'));
  const storage = new LocalStorage(join(dir, 'videos'));
  const stop = new AbortController();
  const worker = new Worker({
    store,
    storage,
    downloader: { download },
    thumbnailer: {
      async create(video, target) {
        if ((await readFile(video, 'utf8')) === 'sound') throw Error('none');
        await writeFile(target, 'jpeg');
      },
    },
    tempDir: join(dir, 'tmp'),
    concurrency: 1,
    signal: stop.signal,
    pollMs: 5,
  }).run();
  t.after(async () => {
    stop.abort();
    await worker;
    close();
    await rm(dir, { recursive: true });
  });
  const app = createApp({ store, storage });
  const add = (url: string) =>
    app.request('/api/downloads', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ url }),
    });
  const settled = async () => {
    for (let i = 0; i < 400; i++) {
      const res = await app.request('/api/downloads');
      const rows = downloadSchema.array().parse(await res.json());
      if (rows.every((r) => r.status === 'done' || r.status === 'failed')) {
        return rows;
      }
      await sleep(5);
    }
    throw new Error('Downloads did not finish');
  };
  const videos = () => readdir(join(dir, 'videos', 'local')).catch(() => []);
  return { app, store, add, settled, videos };
}

test('health answers in the shared format', async (t) => {
  const { app } = await setup(t);
  healthSchema.parse(await (await app.request('/api/health')).json());
});

test('a link is downloaded, played in parts and removed', async (t) => {
  const { app, add, settled, videos } = await setup(t);
  assert.equal((await add('https://example.com/v')).status, 201);
  const [row] = await settled();
  assert.equal(row?.title, 'A title');

  const file = `/api/downloads/${row?.id}/file`;
  const whole = await app.request(file);
  assert.equal(whole.headers.get('content-type'), 'video/mp4');
  assert.equal(await whole.text(), '0123456789');
  const part = await app.request(file, { headers: { range: 'bytes=2-4' } });
  assert.equal(part.status, 206);
  assert.equal(part.headers.get('content-range'), 'bytes 2-4/10');
  assert.equal(await part.text(), '234');

  const thumbnail = await app.request(`/api/downloads/${row?.id}/thumbnail`);
  assert.equal(thumbnail.headers.get('content-type'), 'image/jpeg');
  assert.equal(await thumbnail.text(), 'jpeg');

  const remove = () =>
    app.request(`/api/downloads/${row?.id}`, { method: 'DELETE' });
  assert.equal((await remove()).status, 204);
  assert.deepEqual(await videos(), []);
  assert.equal((await remove()).status, 404);
  assert.equal((await app.request(file)).status, 404);
});

test('a download without a picture still succeeds', async (t) => {
  const { app, add, settled } = await setup(t);
  await add('https://example.com/sound');
  const [row] = await settled();
  assert.equal(row?.status, 'done');
  const res = await app.request(`/api/downloads/${row?.id}/thumbnail`);
  assert.equal(res.status, 404);
});

test('a failed download keeps its reason', async (t) => {
  const { add, settled } = await setup(t);
  await add('https://example.com/bad');
  const [row] = await settled();
  assert.equal(row?.status, 'failed');
  assert.equal(row?.error, 'ERROR: no video');
});

test('removing a running download leaves no file behind', async (t) => {
  const started = Promise.withResolvers<void>();
  const go = Promise.withResolvers<void>();
  const { app, add, settled, videos } = await setup(t, async (...args) => {
    if (args[0].endsWith('slow')) {
      started.resolve();
      await go.promise;
    }
    return fakeDownload(...args);
  });
  const { id } = downloadSchema.parse(
    await (await add('https://example.com/slow')).json(),
  );
  await started.promise;
  await app.request(`/api/downloads/${id}`, { method: 'DELETE' });
  go.resolve();
  // The worker takes one at a time, so the slow one is over once this is done.
  await add('https://example.com/next');
  const rows = await settled();
  const { id: next } = rows[0] ?? {};
  assert.deepEqual((await videos()).sort(), [
    `${next}.mp4`,
    `${next}.thumb.jpg`,
  ]);
});

test('bad requests and unknown paths are refused', async (t) => {
  const { app, add } = await setup(t);
  assert.equal((await add('--exec=id')).status, 400);
  const form = await app.request('/api/downloads', {
    method: 'POST',
    headers: { 'content-type': 'text/plain' },
    body: '{"url":"https://example.com"}',
  });
  assert.equal(form.status, 415);
  assert.equal((await app.request('/api/nope')).status, 404);
});

test('ranges', () => {
  assert.equal(parseRange(undefined, 10), undefined);
  assert.equal(parseRange('bytes=0-1,4-5', 10), undefined);
  assert.deepEqual(parseRange('bytes=0-', 10), { start: 0, end: 9 });
  assert.deepEqual(parseRange('bytes=5-99', 10), { start: 5, end: 9 });
  assert.deepEqual(parseRange('bytes=-3', 10), { start: 7, end: 9 });
  assert.equal(parseRange('bytes=10-', 10), 'invalid');
});

test('config has defaults and rejects an unknown role', () => {
  assert.equal(loadConfig({}).ROLE, 'all');
  assert.throws(() => loadConfig({ ROLE: 'boss' }));
});
