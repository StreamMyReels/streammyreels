import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import {
  downloadSchema,
  lookupSchema,
  subscriptionSchema,
  videoListSchema,
} from '@streammyreels/shared';
import type { LinkReader } from '../src/download/index.ts';
import { NameFinder } from '../src/download/index.ts';
import { YtDlpProgress } from '../src/download/yt-dlp-progress.ts';
import { fakeDownload, setup } from './setup.ts';

const link = (n: number) => `https://example.com/${n}`;

/** A channel whose videos the test can change. */
function fakeChannel(numbers: number[]) {
  const read: LinkReader['read'] = async (url, _signal, options) => ({
    url,
    kind: 'channel',
    title: 'A channel',
    videos: numbers
      .slice(0, options?.limit)
      .map((n) => ({ url: link(n), title: `Video ${n}`, duration: 5 })),
  });
  return { numbers, read };
}

test('a followed channel brings new videos and drops old ones', async (t) => {
  const channel = fakeChannel([3, 2, 1]);
  const server = await setup(t, fakeDownload, channel.read);
  const { app, send, settled } = server;
  const follow = {
    url: 'https://example.com/channel',
    kind: 'channel',
    title: 'A channel',
    keep: 2,
  };
  const res = await send('POST', '/subscriptions', follow);
  assert.equal(res.status, 201);
  const { id } = subscriptionSchema.parse(await res.json());
  assert.equal((await send('POST', '/subscriptions', follow)).status, 409);

  const get = async () => {
    const answer = await app.request('/api/subscriptions');
    return subscriptionSchema.array().parse(await answer.json())[0];
  };
  const checked = async () => {
    for (let i = 0; i < 400; i++) {
      if ((await get())?.checkedAt) return (await settled()).map((r) => r.url);
      await sleep(5);
    }
    throw new Error('The channel was not checked');
  };
  const check = async () => {
    await send('POST', '/subscriptions/check', {});
    return (await checked()).sort();
  };
  assert.deepEqual((await checked()).sort(), [link(2), link(3)]);
  assert.equal((await get())?.unwatched, 2);

  // 3 is in a list, so it stays when 4 and 5 arrive. 2 does not.
  const third = (await settled()).find((r) => r.url === link(3));
  const list = videoListSchema.parse(
    await (await send('POST', '/lists', { name: 'Best' })).json(),
  );
  await send('PATCH', `/lists/${list.id}`, { downloadIds: [third?.id] });
  channel.numbers.unshift(5, 4);
  assert.deepEqual(await check(), [link(3), link(4), link(5)]);
  assert.equal((await server.videos()).length, 6);

  // What the user removes does not come back.
  const fifth = (await settled()).find((r) => r.url === link(5));
  await app.request(`/api/downloads/${fifth?.id}`, { method: 'DELETE' });
  assert.deepEqual(await check(), [link(3), link(4)]);

  // What the site deletes stays, also when newer videos arrive.
  channel.numbers.splice(channel.numbers.indexOf(4), 1);
  channel.numbers.unshift(7, 6);
  const all = [link(3), link(4), link(6), link(7)];
  assert.deepEqual(await check(), all);

  // A site that shows nothing for once must not empty the library.
  channel.numbers.length = 0;
  assert.deepEqual(await check(), all);

  const path = `/api/subscriptions/${id}`;
  assert.equal((await app.request(path, { method: 'DELETE' })).status, 204);
  assert.equal((await app.request(path, { method: 'DELETE' })).status, 404);
  assert.equal((await settled()).length, 4);
});

test('lists are made, renamed, filled and removed', async (t) => {
  const { app, send, add } = await setup(t);
  assert.equal((await send('POST', '/lists', { name: ' ' })).status, 400);
  const made = await send('POST', '/lists', { name: 'Travel' });
  const { id } = videoListSchema.parse(await made.json());
  const video = downloadSchema.parse(await (await add(link(1))).json());
  const body = { name: 'Trips', downloadIds: [video.id] };
  assert.equal((await send('PATCH', `/lists/${id}`, body)).status, 204);
  const lists = await (await app.request('/api/lists')).json();
  assert.deepEqual(lists, [{ id, ...body }]);
  const twice = { downloadIds: [video.id, video.id] };
  assert.equal((await send('PATCH', `/lists/${id}`, twice)).status, 400);
  assert.equal((await send('PATCH', '/lists/nope', body)).status, 404);
  const path = `/api/lists/${id}`;
  assert.equal((await app.request(path, { method: 'DELETE' })).status, 204);
  assert.equal((await app.request(path, { method: 'DELETE' })).status, 404);
});

test('a link is looked up, and chosen videos are added once', async (t) => {
  const { read } = fakeChannel([2, 1]);
  const { send, settled } = await setup(t, fakeDownload, read);
  const res = await send('POST', '/lookups', { url: link(9) });
  const { videos } = lookupSchema.parse(await res.json());
  for (let i = 0; i < 2; i++) {
    const added = await send('POST', '/downloads/many', { videos });
    assert.equal(added.status, 204);
  }
  const rows = await settled();
  assert.equal(rows.length, 2);
  const path = `/downloads/${rows[0]?.id}/watched`;
  assert.equal((await send('PUT', path, {})).status, 204);
  assert.ok((await settled())[0]?.watchedAt);
});

test('a look inside a link can ask for the whole list', async (t) => {
  const asked: unknown[] = [];
  const channel = fakeChannel([1]);
  const { send } = await setup(t, fakeDownload, (url, signal, options) => {
    asked.push(options?.wholeList);
    return channel.read(url, signal, options);
  });
  await send('POST', '/lookups', { url: link(9) });
  await send('POST', '/lookups', { url: link(9), wholeList: true });
  assert.deepEqual(asked, [false, true]);
});

test('a link that cannot be read says why', async (t) => {
  const { send } = await setup(t);
  const res = await send('POST', '/lookups', { url: link(1) });
  assert.equal(res.status, 422);
  assert.deepEqual(await res.json(), { error: 'No such link' });
});

test('a waiting video gets its name', async (t) => {
  const go = Promise.withResolvers<void>();
  const { store, add, settled } = await setup(t, async (...args) => {
    await go.promise;
    return fakeDownload(...args);
  });
  await add(link(1));
  await add(link(2));
  const { read } = fakeChannel([2]);
  const names = new NameFinder(store, { read }, new AbortController().signal);
  while ((await store.listUnnamed(new Date(Date.now() + 1000))).length > 1) {
    await sleep(5);
  }
  assert.equal(await names.findNext(new Date(Date.now() + 1000)), true);
  assert.equal(await names.findNext(new Date(Date.now() + 1000)), false);
  assert.equal((await store.list('local'))[0]?.title, 'A channel');
  go.resolve();
  await settled();
});

test('progress adds up the picture and the sound', () => {
  const progress = new YtDlpProgress();
  const part = (
    status: string,
    downloaded_bytes: number,
    total_bytes: number,
  ) =>
    progress.read(
      `PART ${JSON.stringify({ status, downloaded_bytes, total_bytes, speed: 10 })}`,
    );
  const info = progress.read(
    'INFO {"title": "T", "uploader": "U", "duration": 4.6, "filesize_approx": 100}',
  );
  assert.deepEqual(info, {
    title: 'T',
    channel: 'U',
    duration: 5,
    totalBytes: 100,
  });
  assert.equal(part('downloading', 40, 80)?.progress, 40);
  assert.equal(part('downloading', 40, 80)?.secondsLeft, 6);
  assert.equal(part('finished', 80, 80)?.progress, 80);
  assert.equal(part('downloading', 10, 20)?.progress, 90);
  assert.equal(part('finished', 20, 20)?.progress, 99);
  assert.equal(progress.read('something else'), undefined);
});
