import type { TranscriptLine } from '@streammyreels/shared';

const TIME = /^(?:(\d+):)?(\d\d):(\d\d[.,]\d+)\s+-->/;
const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  nbsp: ' ',
  lrm: '',
  rlm: '',
  '#39': "'",
};

const plainText = (line: string) =>
  line
    .replace(/<[^>]*>/g, '')
    .replace(/&(#?\w+);/g, (all, name) => ENTITIES[name] ?? all)
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Reads the lines of a WebVTT file. Subtitles made by a site often roll: each
 * one shows the line before it again, which is left out here.
 */
export function parseVtt(vtt: string): TranscriptLine[] {
  const lines: TranscriptLine[] = [];
  let start: number | undefined;
  for (const line of vtt.split(/\r?\n/)) {
    const time = TIME.exec(line);
    if (time) {
      const [, hours = 0, minutes, seconds = ''] = time;
      start =
        Number(hours) * 3600 +
        Number(minutes) * 60 +
        Number(seconds.replace(',', '.'));
    } else if (line === '') {
      start = undefined;
    } else if (start !== undefined) {
      const text = plainText(line);
      if (text && text !== lines.at(-1)?.text) lines.push({ start, text });
    }
  }
  return lines;
}
