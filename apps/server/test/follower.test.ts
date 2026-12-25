import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { subscriptionSchema } from '@streammyreels/shared';
import { fakeDownload, setup } from './setup.ts';

const link = (n: number) => `https://example.com/${n}`;

test('an incomplete answer from the site deletes nothing', async (t) => {
  let broken = false;
  const { app, send, settled } = await setup(
    t,
    fakeDownload,
    async (url, _signal, options) => ({
      url,
      kind: 'channel',
      title: 'A channel',
      videos:
        broken && options?.limit
          ? []
          : [link(2), link(1)].map((l) => ({ url: l, title: l, duration: 5 })),
    }),
  );
  const checked = async () => {
    for (let i = 0; i < 400; i++) {
      const res = await app.request('/api/subscriptions');
      const [row] = subscriptionSchema.array().parse(await res.json());
      if (row?.checkedAt) return (await settled()).map((r) => r.url).sort();
      await sleep(5);
    }
    throw new Error('The channel was not checked');
  };
  const url = 'https://example.com/channel';
  const follow = { url, kind: 'channel', title: 'A channel', keep: 2 };
  await send('POST', '/subscriptions', follow);
  assert.deepEqual(await checked(), [link(1), link(2)]);
  broken = true;
  await send('POST', '/subscriptions/check', {});
  assert.deepEqual(await checked(), [link(1), link(2)]);
});
