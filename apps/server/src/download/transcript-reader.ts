import type { TranscriptLine } from '@streammyreels/shared';

export interface TranscriptReader {
  /**
   * Gets what is said in a video, in its own language if that is known.
   * Returns nothing if the source has no transcript.
   */
  read(
    url: string,
    language: string | undefined,
    folder: string,
    signal: AbortSignal,
  ): Promise<TranscriptLine[]>;
}
