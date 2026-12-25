import type { DownloadProgress } from '@streammyreels/db';
import { z } from 'zod';

const infoSchema = z.object({
  title: z.string().nullish(),
  channel: z.string().nullish(),
  uploader: z.string().nullish(),
  duration: z.number().nullish(),
  filesize_approx: z.number().nullish(),
});

const partSchema = z.object({
  status: z.string(),
  downloaded_bytes: z.number().nullish(),
  total_bytes: z.number().nullish(),
  total_bytes_estimate: z.number().nullish(),
  speed: z.number().nullish(),
});

/**
 * Adds up the files of one video: picture and sound often come separately,
 * and yt-dlp counts each from zero.
 */
export class YtDlpProgress {
  /** Makes yt-dlp print the lines that this class reads. */
  static readonly args = [
    '--newline',
    '--progress',
    '--print',
    'before_dl:INFO %(.{title,channel,uploader,duration,filesize_approx})j',
    '--progress-template',
    'download:PART %(progress.{status,downloaded_bytes,total_bytes,total_bytes_estimate,speed})j',
  ];

  #expected = 0;
  #finished = 0;
  #percent = 0;

  /** Returns what a printed line says, if it is about progress. */
  read(line: string): DownloadProgress | undefined {
    if (line.startsWith('INFO ')) {
      const info = infoSchema.parse(JSON.parse(line.slice(5)));
      this.#expected = info.filesize_approx ?? 0;
      return {
        title: info.title ?? null,
        channel: info.channel ?? info.uploader ?? null,
        duration: info.duration ? Math.round(info.duration) : null,
        totalBytes: this.#expected || null,
      };
    }
    if (line.startsWith('PART ')) {
      const part = partSchema.parse(JSON.parse(line.slice(5)));
      return this.#add(part);
    }
    return undefined;
  }

  #add(part: z.infer<typeof partSchema>): DownloadProgress | undefined {
    const size = part.total_bytes ?? part.total_bytes_estimate ?? 0;
    const bytes = this.#finished + (part.downloaded_bytes ?? 0);
    const total = Math.max(this.#expected, this.#finished + size, bytes);
    if (part.status === 'finished') this.#finished = bytes;
    if (total === 0) return undefined;
    // It is only done once the files are joined and stored.
    const percent = Math.min(99, Math.floor((bytes / total) * 100));
    this.#percent = Math.max(this.#percent, percent);
    return {
      progress: this.#percent,
      totalBytes: Math.round(total),
      secondsLeft: part.speed ? Math.ceil((total - bytes) / part.speed) : null,
    };
  }
}
