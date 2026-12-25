import type { DownloadProgress } from '@streammyreels/db';
import type { Downloaded } from './downloaded.ts';
import type { Downloader } from './downloader.ts';
import { runYtDlp } from './run-yt-dlp.ts';
import { YtDlpProgress } from './yt-dlp-progress.ts';

export class YtDlpDownloader implements Downloader {
  readonly #program: string;

  constructor(program: string) {
    this.#program = program;
  }

  async download(
    url: string,
    folder: string,
    signal: AbortSignal,
    onProgress: (progress: DownloadProgress) => void,
  ): Promise<Downloaded> {
    const args = [
      '--no-playlist',
      '--no-simulate',
      // Otherwise it leaves out missing pieces without a word.
      '--abort-on-unavailable-fragments',
      // Formats every browser and phone can play, if there are any.
      '--format-sort',
      'vcodec:h264,res,acodec:aac',
      '--merge-output-format',
      'mp4',
      '--output',
      'video.%(ext)s',
      '--paths',
      folder,
      ...YtDlpProgress.args,
      '--print',
      'after_move:DONE %(.{title,filepath,language})j',
    ];
    const progress = new YtDlpProgress();
    let done = '';
    await runYtDlp(this.#program, args, url, signal, (line) => {
      if (line.startsWith('DONE ')) done = line.slice(5);
      const news = progress.read(line);
      if (news) onProgress(news);
    });
    if (!done) throw new Error('There is no video behind this link');
    const { title, filepath, language } = JSON.parse(done);
    return {
      title: String(title),
      file: String(filepath),
      language: language ? String(language) : undefined,
    };
  }
}
