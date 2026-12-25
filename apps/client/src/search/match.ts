import type { Download, TranscriptLine } from '@streammyreels/shared';

/** A video that fits the search, by its name or by what is said in it. */
export interface Match {
  item: Download;
  lines: TranscriptLine[];
}
