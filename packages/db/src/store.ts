import type { DownloadResult } from './download-result.ts';
import type { DownloadRow } from './download-row.ts';

/** Where downloads are kept. */
export interface Store {
  add(ownerId: string, url: string): Promise<DownloadRow>;
  /** Newest first. */
  list(ownerId: string): Promise<DownloadRow[]>;
  get(ownerId: string, id: string): Promise<DownloadRow | undefined>;
  /** Returns what it removed. */
  remove(ownerId: string, id: string): Promise<DownloadRow | undefined>;
  /** Takes the oldest queued download. Safe with several callers. */
  claim(): Promise<DownloadRow | undefined>;
  /** Returns false if the download was removed in the meantime. */
  finish(id: string, result: DownloadResult): Promise<boolean>;
  /** Counts the downloads of all owners. Leaves out a status without any. */
  countByStatus(): Promise<Partial<Record<DownloadRow['status'], number>>>;
  /** Queues downloads that a stopped worker left unfinished. */
  requeueRunning(): Promise<void>;
}
