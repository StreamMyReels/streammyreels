import { simpleText, type TranscriptLine } from '@streammyreels/shared';

/** The text of all lines, in the form that searches use. */
export const wordsOf = (lines: TranscriptLine[]): string =>
  lines.map((line) => simpleText(line.text)).join(' ');

/** The first places where the words are said, also if they run over lines. */
export function findLines(
  lines: TranscriptLine[],
  words: string,
  limit: number,
): TranscriptLine[] {
  const all = wordsOf(lines);
  const found: TranscriptLine[] = [];
  let lineStart = 0;
  let at = all.indexOf(words);
  for (const [i, line] of lines.entries()) {
    if (at < 0 || found.length === limit) break;
    const lineEnd = lineStart + simpleText(line.text).length;
    if (at <= lineEnd) {
      const next = at + words.length > lineEnd + 1 ? lines[i + 1] : undefined;
      const text = next ? `${line.text} ${next.text}` : line.text;
      found.push({ start: line.start, text });
      at = all.indexOf(words, lineEnd);
    }
    lineStart = lineEnd + 1;
  }
  return found;
}
