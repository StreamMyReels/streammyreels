import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import {
  downloadSchema,
  searchResultSchema,
  transcriptLineSchema,
} from '@streammyreels/shared';
import { parseVtt } from '../src/download/parse-vtt.ts';
import { setup } from './setup.ts';

test('playing goes on where it stopped', async (t) => {
  const { app, send, add, settled } = await setup(t);
  await add('https://example.com/v');
  const [row] = await settled();
  assert.equal(row?.position, 0);
  const path = `/downloads/${row?.id}/position`;
  assert.equal((await send('PUT', path, { seconds: 42 })).status, 204);
  assert.equal((await send('PUT', path, { seconds: -1 })).status, 400);
  const other = `/downloads/${crypto.randomUUID()}/position`;
  assert.equal((await send('PUT', other, { seconds: 1 })).status, 404);
  const res = await app.request('/api/downloads');
  const [now] = downloadSchema.array().parse(await res.json());
  assert.equal(now?.position, 42);
});

test('a video is found by what is said in it', async (t) => {
  const { app, add, settled } = await setup(t);
  await add('https://example.com/v');
  await add('https://example.com/silent');
  const rows = await settled();
  const id = rows.find((r) => r.url.endsWith('/v'))?.id;
  const silent = rows.find((r) => r.url.endsWith('silent'));
  assert.equal(silent?.status, 'done');
  const search = async (q: string) => {
    const res = await app.request(`/api/search?q=${encodeURIComponent(q)}`);
    return searchResultSchema.array().parse(await res.json());
  };
  // The transcript arrives after the video.
  for (let i = 0; i < 100 && (await search('sea')).length === 0; i++) {
    await sleep(5);
  }
  assert.deepEqual(await search('CAFE'), [
    { downloadId: id, lines: [{ start: 4.5, text: 'Café by the sea' }] },
  ]);
  assert.deepEqual((await search('from the cafe'))[0]?.lines, [
    { start: 1, text: 'Hello from the Café by the sea' },
  ]);
  assert.deepEqual(await search('100%'), []);
  assert.equal((await app.request('/api/search?q=a')).status, 400);

  const res = await app.request(`/api/downloads/${id}/transcript`);
  const lines = transcriptLineSchema.array().parse(await res.json());
  assert.equal(lines.length, 2);
  const none = await app.request(`/api/downloads/${silent?.id}/transcript`);
  assert.equal(none.status, 404);
});

test('rolling subtitles are read once', () => {
  const vtt = `WEBVTT
Kind: captions

00:00:00.160 --> 00:00:01.990 align:start position:0%
 
all<00:00:00.640><c> right</c>

00:00:01.990 --> 00:00:02.000
all right
 

01:02:03.500 --> 01:02:05.000
all right
so here &amp; there
`;
  assert.deepEqual(parseVtt(vtt), [
    { start: 0.16, text: 'all right' },
    { start: 3723.5, text: 'so here & there' },
  ]);
});
