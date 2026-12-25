import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { Thumbnailer } from './thumbnailer.ts';

const run = promisify(execFile);

export class FfmpegThumbnailer implements Thumbnailer {
  async create(
    video: string,
    target: string,
    atSeconds: number,
    signal: AbortSignal,
  ): Promise<void> {
    // "thumbnail" picks the most typical of the frames there, which skips most
    // black and blurred ones.
    const filter = 'thumbnail,scale=640:-2';
    const args = [
      '-v',
      'error',
      '-ss',
      String(atSeconds),
      '-i',
      video,
      '-vf',
      filter,
      '-frames:v',
      '1',
    ];
    await run('ffmpeg', [...args, target], { signal });
  }
}
