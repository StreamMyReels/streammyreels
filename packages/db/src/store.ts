import type { DownloadProgress } from './download-progress.ts';
import type { DownloadResult } from './download-result.ts';
import type { DownloadRow } from './download-row.ts';

/** Where downloads are kept. */
export interface Store {
  add(ownerId: string, url: string): Promise<DownloadRow>;
  /** Skips videos that the owner already has the latest version of. */
  addMany(
    ownerId: string,
    videos: { url: string; title: string | null }[],
    subscriptionId?: string,
  ): Promise<void>;
  /** Newest first. */
  list(ownerId: string): Promise<DownloadRow[]>;
  get(ownerId: string, id: string): Promise<DownloadRow | undefined>;
  /** Returns what it removed. */
  remove(ownerId: string, id: string): Promise<DownloadRow | undefined>;
  /** Takes the oldest queued download. Safe with several callers. */
  claim(): Promise<DownloadRow | undefined>;
  /** Of all owners: queued downloads that still need a name. */
  listUnnamed(addedBefore: Date): Promise<DownloadRow[]>;
  /** Returns false if there is no such download. */
  markWatched(ownerId: string, id: string): Promise<boolean>;
  /** Returns false if the download was removed in the meantime. */
  progress(id: string, progress: DownloadProgress): Promise<boolean>;
  /** Returns false if the download was removed in the meantime. */
  finish(id: string, result: DownloadResult): Promise<boolean>;
  /** Of all owners: the latest version that waits longest for a look at its source. */
  nextToRecheck(lastCheckBefore: Date): Promise<DownloadRow | undefined>;
  /** Notes a look at the source, and whether the video was gone, if known. */
  finishRecheck(row: DownloadRow, gone?: boolean): Promise<void>;
  /** Queues a newer version. The old one gets its number when that is done. */
  addVersion(old: DownloadRow): Promise<void>;
  /** Counts the downloads of all owners. Leaves out a status without any. */
  countByStatus(): Promise<Partial<Record<DownloadRow['status'], number>>>;
  /** Queues downloads that a stopped worker left unfinished. */
  requeueRunning(): Promise<void>;
}
