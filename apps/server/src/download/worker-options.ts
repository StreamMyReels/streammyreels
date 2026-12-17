import type { Store } from '@streammyreels/db';
import type { Metrics } from '../metrics/index.ts';
import type { Storage } from '../storage/index.ts';
import type { Downloader } from './downloader.ts';
import type { Thumbnailer } from './thumbnailer.ts';
import type { VideoChecker } from './video-checker.ts';

export interface WorkerOptions {
  store: Store;
  storage: Storage;
  downloader: Downloader;
  checker: VideoChecker;
  thumbnailer: Thumbnailer;
  tempDir: string;
  concurrency: number;
  /** Stops the worker. */
  signal: AbortSignal;
  pollMs?: number;
  metrics?: Metrics | undefined;
}
