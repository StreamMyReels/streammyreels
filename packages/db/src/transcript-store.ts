import type { SearchResult, TranscriptLine } from '@streammyreels/shared';

/** What is said in the videos. */
export interface TranscriptStore {
  /** Replaces the lines of a video. Fails if the video is gone. */
  save(downloadId: string, lines: TranscriptLine[]): Promise<void>;
  /** Undefined if the video has none. */
  get(
    ownerId: string,
    downloadId: string,
  ): Promise<TranscriptLine[] | undefined>;
  /** Finds videos in which these words are said, newest first. */
  search(ownerId: string, text: string): Promise<SearchResult[]>;
}
