import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { serve } from '@hono/node-server';
import { openSqlite } from '@streammyreels/db';
import { createApp } from './api/index.ts';
import { loadConfig } from './config.ts';
import {
  FfmpegThumbnailer,
  Worker,
  YtDlpDownloader,
} from './download/index.ts';
import { log } from './log.ts';
import { PrometheusMetrics, serveMetrics } from './metrics/index.ts';
import { LocalStorage } from './storage/index.ts';

const config = loadConfig(process.env);
const dataDir = resolve(config.DATA_DIR);
await mkdir(dataDir, { recursive: true });

const { store, close } = await openSqlite(join(dataDir, 'streammyreels.db'));
const storage = new LocalStorage(join(dataDir, 'videos'));
const stop = new AbortController();
const metrics = config.METRICS_PORT
  ? new PrometheusMetrics(store, dataDir)
  : undefined;
const metricsServer =
  metrics && config.METRICS_PORT
    ? serveMetrics(metrics, config.METRICS_PORT)
    : undefined;

const server =
  config.ROLE === 'worker'
    ? undefined
    : serve(
        {
          fetch: createApp({
            ...config,
            store,
            storage,
            metrics,
          }).fetch,
          port: config.PORT,
        },
        (i) => log('listening', { port: i.port }),
      );

const worker =
  config.ROLE === 'api'
    ? undefined
    : new Worker({
        store,
        storage,
        downloader: new YtDlpDownloader(config.YT_DLP_PATH),
        thumbnailer: new FfmpegThumbnailer(),
        tempDir: join(dataDir, 'tmp'),
        concurrency: config.MAX_CONCURRENT_DOWNLOADS,
        signal: stop.signal,
        metrics,
      }).run();

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, async () => {
    stop.abort();
    server?.close();
    metricsServer?.close();
    await worker;
    close();
    // Open video streams would otherwise keep the process alive.
    process.exit(0);
  });
}
