import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { Downloaded } from './downloaded.ts';
import type { Downloader } from './downloader.ts';

const run = promisify(execFile);

export class YtDlpDownloader implements Downloader {
  readonly #program: string;

  constructor(program: string) {
    this.#program = program;
  }

  async download(
    url: string,
    folder: string,
    signal: AbortSignal,
  ): Promise<Downloaded> {
    const args = [
      '--ignore-config',
      '--no-playlist',
      '--no-progress',
      '--no-simulate',
      '--js-runtimes',
      'node',
      // Formats every browser and phone can play, if there are any.
      '--format-sort',
      'vcodec:h264,res,acodec:aac',
      '--merge-output-format',
      'mp4',
      '--output',
      'video.%(ext)s',
      '--paths',
      folder,
      '--print',
      'after_move:%(.{title,filepath})j',
      '--',
      url,
    ];
    try {
      const { stdout } = await run(this.#program, args, {
        signal,
        maxBuffer: 16 * 1024 * 1024,
      });
      const last = stdout.trim().split('\n').at(-1) ?? '';
      const { title, filepath } = JSON.parse(last);
      return { title: String(title), file: String(filepath) };
    } catch (error) {
      const { stderr } = error as { stderr?: string };
      const reason = stderr?.split('\n').findLast((l) => l.startsWith('ERROR'));
      throw new Error(reason ?? (error as Error).message, { cause: error });
    }
  }
}
