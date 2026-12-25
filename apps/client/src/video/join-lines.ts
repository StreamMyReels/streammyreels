import type { TranscriptLine } from '@streammyreels/shared';

const LETTERS = 120;
const PAUSE_SECONDS = 15;

/** Subtitles are short pieces of sentences: joins them to read more easily. */
export function joinLines(lines: TranscriptLine[]): TranscriptLine[] {
  const joined: TranscriptLine[] = [];
  let lastStart = 0;
  for (const { start, text } of lines) {
    const last = joined.at(-1);
    if (last && last.text.length < LETTERS && start - lastStart < PAUSE_SECONDS)
      last.text += ` ${text}`;
    else joined.push({ start, text });
    lastStart = start;
  }
  return joined;
}
