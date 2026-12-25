import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { TranscriptLine } from '@streammyreels/shared';
import { parseVtt } from './parse-vtt.ts';
import { runYtDlp } from './run-yt-dlp.ts';
import type { TranscriptReader } from './transcript-reader.ts';

/** Reads the subtitles of a video, or else the ones that the site made. */
export class YtDlpTranscriptReader implements TranscriptReader {
  readonly #program: string;

  constructor(program: string) {
    this.#program = program;
  }

  async read(
    url: string,
    language: string | undefined,
    folder: string,
    signal: AbortSignal,
  ): Promise<TranscriptLine[]> {
    // Only a few: sites refuse someone who asks for all translations.
    const wanted = /^[\w-]+$/.test(language ?? '') ? language : 'en';
    const args = [
      '--no-playlist',
      '--skip-download',
      '--write-subs',
      '--write-auto-subs',
      '--sub-langs',
      `${wanted},${wanted}-orig,.*-orig`,
      '--sub-format',
      'vtt/best',
      '--convert-subs',
      'vtt',
      '--paths',
      folder,
      '--output',
      'transcript.%(ext)s',
    ];
    // One track that the site refuses must not lose the others.
    const failure = await runYtDlp(this.#program, args, url, signal, () => {})
      .then(() => undefined)
      .catch((error: unknown) => error);
    const files = (await readdir(folder)).filter(
      (name) => name.startsWith('transcript.') && name.endsWith('.vtt'),
    );
    const file =
      files.find((name) => name === `transcript.${wanted}.vtt`) ?? files[0];
    if (!file && failure) throw failure;
    return file ? parseVtt(await readFile(join(folder, file), 'utf8')) : [];
  }
}
