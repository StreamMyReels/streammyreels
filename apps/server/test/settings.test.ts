import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { openSqlite } from '@streammyreels/db';
import { UserSettings } from '../src/settings/index.ts';
import { fakeDownload, setup } from './setup.ts';

const defaults = {
  activeDownloads: 1,
  quality: 'best',
  view: 'cards',
  checkEveryMinutes: 60,
} as const;

test('settings can be read and changed', async (t) => {
  const { app, send } = await setup(t);
  const read = async () => (await app.request('/api/settings')).json();
  assert.deepEqual(await read(), defaults);
  let expected: object = defaults;
  for (const change of [
    { checkEveryMinutes: 360 },
    { activeDownloads: 3 },
    { view: 'list' },
  ]) {
    expected = { ...expected, ...change };
    const res = await send('PATCH', '/settings', change);
    assert.deepEqual(await res.json(), expected);
  }
  for (const wrong of [
    { checkEveryMinutes: 4 },
    { checkEveryMinutes: '30' },
    { activeDownloads: 0 },
    { activeDownloads: 21 },
    { view: 'other' },
  ]) {
    assert.equal((await send('PATCH', '/settings', wrong)).status, 400);
  }
  assert.deepEqual(await read(), expected);
});

test('each owner has settings of their own', async (t) => {
  const database = await openSqlite(':memory:');
  t.after(() => database.close());
  const settings = new UserSettings(database.settings, defaults);
  await settings.change('one', { checkEveryMinutes: 5 });
  assert.equal((await settings.get('one')).checkEveryMinutes, 5);
  assert.equal((await settings.get('two')).checkEveryMinutes, 60);
});

test('as many downloads run as the user allows', async (t) => {
  let running = 0;
  let most = 0;
  const { send, add, settled } = await setup(t, async (...args) => {
    most = Math.max(most, ++running);
    await sleep(100);
    running--;
    return await fakeDownload(...args);
  });
  for (let i = 0; i < 3; i++) await add(`https://example.com/${i}`);
  await settled();
  assert.equal(most, 1);
  await send('PATCH', '/settings', { activeDownloads: 3 });
  for (let i = 3; i < 9; i++) await add(`https://example.com/${i}`);
  await settled();
  assert.equal(most, 3);
});

test('downloads come in the quality that the user chose', async (t) => {
  const asked: string[] = [];
  const { send, add, settled } = await setup(t, async (...args) => {
    asked.push(args[4]);
    return await fakeDownload(...args);
  });
  await add('https://example.com/1');
  await settled();
  await send('PATCH', '/settings', { quality: 'sound' });
  await add('https://example.com/2');
  await settled();
  assert.deepEqual(asked, ['best', 'sound']);
  const res = await send('PATCH', '/settings', { quality: '8000' });
  assert.equal(res.status, 400);
});
