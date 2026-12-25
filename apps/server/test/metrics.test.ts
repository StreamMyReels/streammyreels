import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openSqlite } from '@streammyreels/db';
import { createApp } from '../src/api/index.ts';
import { PrometheusMetrics } from '../src/metrics/index.ts';
import { routeName } from '../src/metrics/route-name.ts';
import { UserSettings } from '../src/settings/index.ts';
import { LocalStorage } from '../src/storage/index.ts';

test('paths become a small number of routes', () => {
  assert.equal(routeName('/api/downloads'), '/api/downloads');
  assert.equal(routeName('/api/downloads/1/file'), '/api/downloads/:id/file');
  assert.equal(routeName('/api/downloads/1/x'), 'other');
  assert.equal(routeName('/api/nothing'), 'other');
  assert.equal(routeName('/index.html'), 'web');
});

test('measures requests, downloads and the disk', async () => {
  const database = await openSqlite(':memory:');
  const { store, close } = database;
  const metrics = new PrometheusMetrics(store, '.');
  const app = createApp({
    ...database,
    links: { read: () => Promise.reject() },
    storage: new LocalStorage('.'),
    userSettings: new UserSettings(database.settings, {
      activeDownloads: 1,
      quality: 'best',
      view: 'cards',
      checkEveryMinutes: 60,
    }),
    metrics,
  });
  await store.add('local', 'https://example.com/a');
  await app.request('/api/downloads');
  metrics.onDownload('failed', 2);

  const text = await metrics.text();
  for (const line of [
    /^streammyreels_http_requests_total\{method="GET",route="\/api\/downloads",status="200"\} 1$/m,
    /^streammyreels_downloads\{status="queued"\} 1$/m,
    /^streammyreels_downloads\{status="done"\} 0$/m,
    /^streammyreels_download_duration_seconds_count\{result="failed"\} 1$/m,
    /^streammyreels_disk_bytes\{kind="free"\} [1-9]/m,
  ]) {
    assert.match(text, line);
  }
  close();
});
