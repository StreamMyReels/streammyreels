import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openSqlite } from '@streammyreels/db';
import { UserSettings } from '../src/settings/index.ts';
import { setup } from './setup.ts';

test('the time between checks can be read and changed', async (t) => {
  const { app, send } = await setup(t);
  const read = async () => (await app.request('/api/settings')).json();
  assert.deepEqual(await read(), { checkEveryMinutes: 60 });
  for (const checkEveryMinutes of [30, 360]) {
    const res = await send('PATCH', '/settings', { checkEveryMinutes });
    assert.deepEqual(await res.json(), { checkEveryMinutes });
  }
  for (const checkEveryMinutes of [0, 4, 10081, '30', null]) {
    const res = await send('PATCH', '/settings', { checkEveryMinutes });
    assert.equal(res.status, 400);
  }
  assert.deepEqual(await read(), { checkEveryMinutes: 360 });
});

test('each owner has settings of their own', async (t) => {
  const database = await openSqlite(':memory:');
  t.after(() => database.close());
  const settings = new UserSettings(database.settings, {
    checkEveryMinutes: 60,
  });
  await settings.change('one', { checkEveryMinutes: 5 });
  assert.equal((await settings.get('one')).checkEveryMinutes, 5);
  assert.equal((await settings.get('two')).checkEveryMinutes, 60);
});
