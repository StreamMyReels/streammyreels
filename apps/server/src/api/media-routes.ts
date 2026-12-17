import { extname } from 'node:path';
import { Readable } from 'node:stream';
import { Hono } from 'hono';
import { thumbnailKey } from '../storage/index.ts';
import type { AppOptions } from './app-options.ts';
import { OWNER } from './owner.ts';
import { parseRange } from './parse-range.ts';

const VIDEO_TYPES: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.m4a': 'audio/mp4',
  '.mp3': 'audio/mpeg',
  '.webm': 'video/webm',
};

/** Sends the video and the thumbnail of a download. */
export function mediaRoutes({
  store,
  storage,
}: Pick<AppOptions, 'store' | 'storage'>): Hono {
  const app = new Hono();

  app.get('/:id/thumbnail', async (c) => {
    const video = (await store.get(OWNER, c.req.param('id')))?.storageKey;
    const key = video ? thumbnailKey(video) : undefined;
    const size = key ? await storage.size(key) : undefined;
    if (!key || !size) return c.json({ error: 'Not found' }, 404);
    const body = Readable.toWeb(storage.read(key, 0, size - 1));
    return c.body(body as ReadableStream, 200, {
      'cache-control': 'private, max-age=86400',
      'content-length': String(size),
      'content-type': 'image/jpeg',
    });
  });

  app.get('/:id/file', async (c) => {
    const key = (await store.get(OWNER, c.req.param('id')))?.storageKey;
    const size = key ? await storage.size(key) : undefined;
    if (!key || size === undefined) return c.json({ error: 'Not found' }, 404);

    const range = parseRange(c.req.header('range'), size);
    if (range === 'invalid') {
      return c.body(null, 416, { 'content-range': `bytes */${size}` });
    }
    const { start, end } = range ?? { start: 0, end: size - 1 };
    const headers: Record<string, string> = {
      'accept-ranges': 'bytes',
      'content-length': String(end - start + 1),
      'content-type': VIDEO_TYPES[extname(key)] ?? 'application/octet-stream',
      'x-content-type-options': 'nosniff',
    };
    if (range) headers['content-range'] = `bytes ${start}-${end}/${size}`;
    const body = Readable.toWeb(storage.read(key, start, end));
    return c.body(body as ReadableStream, range ? 206 : 200, headers);
  });

  return app;
}
