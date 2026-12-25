import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { serve } from '@hono/node-server';
import { openSqlite } from '@streammyreels/db';
import { createApp } from './api/index.ts';
import { loadConfig } from './config.ts';
import {
  FfmpegThumbnailer,
  FfmpegVideoChecker,
  NameFinder,
  SourceChecker,
  Worker,
  YtDlpDownloader,
  YtDlpLinkReader,
  YtDlpTranscriptReader,
} from './download/index.ts';
import { log } from './log.ts';
import { PrometheusMetrics, serveMetrics } from './metrics/index.ts';
import { UserSettings } from './settings/index.ts';
import { LocalStorage } from './storage/index.ts';
import { Follower } from './subscriptions/index.ts';

const config = loadConfig(process.env);
const dataDir = resolve(config.DATA_DIR);
await mkdir(dataDir, { recursive: true });

const database = await openSqlite(join(dataDir, 'streammyreels.db'));
const { store } = database;
const storage = new LocalStorage(join(dataDir, 'videos'));
const links = new YtDlpLinkReader(config.YT_DLP_PATH);
const userSettings = new UserSettings(database.settings, {
  activeDownloads: config.MAX_CONCURRENT_DOWNLOADS,
  quality: 'best',
  view: 'cards',
  checkEveryMinutes: config.CHECK_EVERY_MINUTES,
});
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
            ...database,
            storage,
            links,
            userSettings,
            metrics,
          }).fetch,
          port: config.PORT,
        },
        (i) => log('listening', { port: i.port }),
      );

const worker =
  config.ROLE === 'api'
    ? undefined
    : Promise.all([
        new Follower({
          ...database,
          storage,
          links,
          userSettings,
          signal: stop.signal,
        }).run(),
        new NameFinder(store, links, stop.signal).run(),
        new SourceChecker({
          ...database,
          links,
          checkEveryMs: config.RECHECK_HOURS * 3_600_000,
          signal: stop.signal,
        }).run(),
        new Worker({
          store,
          storage,
          downloader: new YtDlpDownloader(config.YT_DLP_PATH),
          checker: new FfmpegVideoChecker(),
          thumbnailer: new FfmpegThumbnailer(),
          transcripts: database.transcripts,
          transcriptReader: new YtDlpTranscriptReader(config.YT_DLP_PATH),
          tempDir: join(dataDir, 'tmp'),
          userSettings,
          signal: stop.signal,
          metrics,
        }).run(),
      ]);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, async () => {
    stop.abort();
    server?.close();
    metricsServer?.close();
    await worker;
    database.close();
    // Open video streams would otherwise keep the process alive.
    process.exit(0);
  });
}
