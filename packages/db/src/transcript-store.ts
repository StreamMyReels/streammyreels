import type { SearchResult, TranscriptLine } from '@streammyreels/shared';
import type { DownloadRow } from './download-row.ts';

/** What is said in the videos. */
export interface TranscriptStore {
  /** Replaces the lines of a video. Does nothing if it was removed since. */
  save(row: DownloadRow, lines: TranscriptLine[]): Promise<void>;
  /** Undefined if the video has none. */
  get(
    ownerId: string,
    downloadId: string,
  ): Promise<TranscriptLine[] | undefined>;
  /** Finds videos in which these words are said, newest first. */
  search(ownerId: string, text: string): Promise<SearchResult[]>;
}
