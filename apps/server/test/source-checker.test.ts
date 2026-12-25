import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type LinkReader, SourceChecker } from '../src/download/index.ts';
import { isGone } from '../src/download/is-gone.ts';
import { fakeDownload, setup } from './setup.ts';

const url = 'https://example.com/1';

test('old versions are kept and numbered, and deleted videos marked', async (t) => {
  let duration = 60;
  let error = '';
  let broken = false;
  const read: LinkReader['read'] = async () => {
    if (error) throw new Error(error);
    const videos = [{ url, title: 'A title', duration }];
    return { url, kind: 'video', title: 'A title', videos };
  };
  const { store, versions, add, settled } = await setup(
    t,
    async (link, folder, signal, onProgress) => {
      if (broken) throw new Error('ERROR: broken');
      onProgress({ duration });
      return await fakeDownload(link, folder, signal, onProgress);
    },
  );
  const checker = new SourceChecker({
    store,
    versions,
    links: { read },
    checkEveryMs: 0,
    signal: new AbortController().signal,
  });
  const check = async () => {
    assert.ok(await checker.checkNext(new Date(Date.now() + 1000)));
    return (await settled()).map((r) => [r.status, r.version, !!r.goneAt]);
  };
  await add(url);
  await settled();

  assert.deepEqual(await check(), [['done', null, false]]);
  // The old one stays the latest until the new one is there.
  duration = 50;
  broken = true;
  const failed = [
    ['failed', null, false],
    ['done', null, false],
  ];
  assert.deepEqual(await check(), failed);
  broken = false;
  const second = [
    ['done', null, false],
    ['done', 1, false],
  ];
  assert.deepEqual(await check(), second);
  assert.deepEqual(await check(), second);
  duration = 40;
  const third = [
    ['done', null, false],
    ['done', 2, false],
    ['done', 1, false],
  ];
  assert.deepEqual(await check(), third);

  error = 'ERROR: [youtube] 1: This video is unavailable';
  const gone = [['done', null, true], ...third.slice(1)];
  assert.deepEqual(await check(), gone);
  // No connection says nothing about the video.
  error = 'ERROR: Unable to download webpage';
  assert.deepEqual(await check(), gone);
  error = '';
  assert.deepEqual(await check(), third);
});

test('only a clear answer means that a video is gone', () => {
  for (const error of [
    "Private video. Sign in if you've been granted access to this video",
    'Video unavailable. This video has been removed by the uploader',
    'Unable to download webpage: HTTP Error 404: Not Found',
  ]) {
    assert.equal(isGone(error), true, error);
  }
  for (const error of [
    "Sign in to confirm you're not a bot",
    "Video unavailable. This content isn't available, try again later",
    'Video unavailable. Not available in your country',
    'HTTP Error 503: Service Unavailable',
  ]) {
    assert.equal(isGone(error), false, error);
  }
});
