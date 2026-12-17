import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { z } from 'zod';
import type { VideoChecker } from './video-checker.ts';

const run = promisify(execFile);

const probeSchema = z.object({
  streams: z.object({ codec_type: z.string().optional() }).array().default([]),
  format: z.object({ duration: z.coerce.number().optional() }).default({}),
});

/** Seconds to play at each place. */
const SAMPLE = 2;

/** Plays a little of the start, the middle and the end. */
export class FfmpegVideoChecker implements VideoChecker {
  async check(
    file: string,
    expectedSeconds: number | undefined,
    signal: AbortSignal,
  ): Promise<number> {
    const { streams, format } = await this.#probe(file, signal);
    const has = (type: string) => streams.some((s) => s.codec_type === type);
    if (!has('video') && !has('audio')) {
      throw new Error('The downloaded file has no picture and no sound');
    }
    const length = format.duration ?? 0;
    // Sites round, and the sound is often a little shorter than the picture.
    if (expectedSeconds && length < expectedSeconds * 0.95 - 2) {
      throw new Error(
        `The download is not complete: ${Math.round(length)} of ${Math.round(expectedSeconds)} seconds`,
      );
    }
    const places = [0, length / 2, length - 2 * SAMPLE].map((s) =>
      Math.max(0, s),
    );
    let frames = 0;
    for (const place of new Set(places)) {
      const played = await this.#play(file, place, signal);
      if (!played.any) {
        throw new Error(
          `The downloaded file is damaged: nothing to play at ${Math.round(place)} seconds`,
        );
      }
      frames += played.frames;
    }
    if (has('video') && frames === 0) {
      throw new Error('The downloaded file is damaged: it shows no picture');
    }
    return length;
  }

  async #probe(file: string, signal: AbortSignal) {
    const entries = 'format=duration:stream=codec_type';
    const args = ['-v', 'error', '-show_entries', entries, '-of', 'json', file];
    try {
      const { stdout } = await run('ffprobe', args, { signal });
      return probeSchema.parse(JSON.parse(stdout));
    } catch (cause) {
      signal.throwIfAborted();
      throw new Error('The downloaded file is not a video', { cause });
    }
  }

  async #play(file: string, start: number, signal: AbortSignal) {
    const input = ['-ss', String(start), '-i', file, '-t', String(SAMPLE)];
    const streams = ['-map', '0:v:0?', '-map', '0:a:0?'];
    const output = ['-progress', 'pipe:1', '-f', 'null', '-'];
    const args = ['-v', 'quiet', '-nostdin', ...input, ...streams, ...output];
    // A failure counts as nothing played.
    const { stdout } = await run('ffmpeg', args, { signal }).catch(() => {
      signal.throwIfAborted();
      return { stdout: '' };
    });
    const last = (name: string) =>
      Number(
        [...stdout.matchAll(RegExp(`^${name}=(\\d+)$`, 'gm'))].at(-1)?.[1],
      ) || 0;
    const frames = last('frame');
    return { frames, any: frames > 0 || last('out_time_us') > 0 };
  }
}
