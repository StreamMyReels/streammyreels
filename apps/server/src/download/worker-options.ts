import type { Store } from '@streammyreels/db';
import type { Metrics } from '../metrics/index.ts';
import type { Storage } from '../storage/index.ts';
import type { Downloader } from './downloader.ts';
import type { Thumbnailer } from './thumbnailer.ts';

export interface WorkerOptions {
  store: Store;
  storage: Storage;
  downloader: Downloader;
  thumbnailer: Thumbnailer;
  tempDir: string;
  concurrency: number;
  /** Stops the worker. */
  signal: AbortSignal;
  pollMs?: number;
  metrics?: Metrics | undefined;
}
