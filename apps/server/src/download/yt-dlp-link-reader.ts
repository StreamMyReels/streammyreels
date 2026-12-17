import { type Lookup, lookupSchema } from '@streammyreels/shared';
import { z } from 'zod';
import type { LinkReader } from './link-reader.ts';
import type { ReadOptions } from './read-options.ts';
import { runYtDlp } from './run-yt-dlp.ts';

const MAX_VIDEOS = 5000;
const HIDDEN = new Set(['[Private video]', '[Deleted video]']);

const text = z.string().nullish();
const entrySchema = z.object({
  url: text,
  webpage_url: text,
  title: text,
  duration: z.number().nullish(),
});
const infoSchema = entrySchema.extend({
  _type: text,
  id: text,
  channel: text,
  channel_id: text,
  uploader_id: text,
  entries: entrySchema
    .extend({ entries: entrySchema.nullable().array().optional() })
    .nullable()
    .array()
    .optional(),
});

export class YtDlpLinkReader implements LinkReader {
  readonly #program: string;

  constructor(program: string) {
    this.#program = program;
  }

  async read(
    url: string,
    signal: AbortSignal,
    options: ReadOptions = {},
  ): Promise<Lookup> {
    const info = await this.#info(url, signal, options);
    const link = info.webpage_url ?? url;
    if (!info.entries) {
      const title = info.title || link;
      const duration = info.duration ?? null;
      return lookupSchema.parse({
        url: link,
        kind: 'video',
        title,
        videos: [{ url: link, title, duration }],
      });
    }
    // The front page of a channel holds its tabs: videos, live, shorts.
    const tabs = info.entries.filter((entry) => entry?.entries);
    const tab =
      tabs.find((entry) => entry?.webpage_url?.endsWith('/videos')) ?? tabs[0];
    const entries = tab?.entries ?? info.entries;
    const isChannel =
      !!info.id && [info.channel_id, info.uploader_id].includes(info.id);
    const videoSchema = lookupSchema.shape.videos.element;
    const videos = new Map<string, Lookup['videos'][number]>();
    for (const entry of entries) {
      if (!entry || HIDDEN.has(entry.title ?? '')) continue;
      const video = videoSchema.safeParse({
        url: entry.url ?? entry.webpage_url,
        title: entry.title ?? null,
        duration: entry.duration ?? null,
      });
      if (video.success) videos.set(video.data.url, video.data);
    }
    return lookupSchema.parse({
      // The tab itself is quicker to read the next time.
      url: tab?.webpage_url ?? link,
      kind: isChannel ? 'channel' : 'playlist',
      title: (isChannel && info.channel) || info.title || link,
      videos: [...videos.values()],
    });
  }

  async #info(url: string, signal: AbortSignal, options: ReadOptions) {
    const { limit = MAX_VIDEOS, wholeList } = options;
    const args = [
      '--flat-playlist',
      wholeList ? '--yes-playlist' : '--no-playlist',
      '--playlist-end',
      String(limit),
      '--dump-single-json',
    ];
    let json = '';
    await runYtDlp(this.#program, args, url, signal, (line) => {
      json = line;
    });
    return infoSchema.parse(JSON.parse(json));
  }
}
