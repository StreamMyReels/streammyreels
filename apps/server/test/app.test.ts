import assert from 'node:assert/strict';
import { test } from 'node:test';
import { downloadSchema, healthSchema } from '@streammyreels/shared';
import { parseRange } from '../src/api/parse-range.ts';
import { loadConfig } from '../src/config.ts';
import { fakeDownload, setup } from './setup.ts';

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

test('a file without contents fails and is not kept', async (t) => {
  const { add, settled, videos } = await setup(t);
  await add('https://example.com/empty');
  const [row] = await settled();
  assert.deepEqual([row?.status, row?.error], ['failed', 'Not a video']);
  assert.deepEqual(await videos(), []);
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
