import type { Store, TranscriptStore } from '@streammyreels/db';
import type { Metrics } from '../metrics/index.ts';
import type { UserSettings } from '../settings/index.ts';
import type { Storage } from '../storage/index.ts';
import type { Downloader } from './downloader.ts';
import type { Thumbnailer } from './thumbnailer.ts';
import type { TranscriptReader } from './transcript-reader.ts';
import type { VideoChecker } from './video-checker.ts';

export interface WorkerOptions {
  store: Store;
  storage: Storage;
  downloader: Downloader;
  checker: VideoChecker;
  thumbnailer: Thumbnailer;
  transcripts: TranscriptStore;
  transcriptReader: TranscriptReader;
  tempDir: string;
  /** Say how many downloads of a user run at the same time. */
  userSettings: UserSettings;
  /** Stops the worker. */
  signal: AbortSignal;
  pollMs?: number;
  metrics?: Metrics | undefined;
}
