import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { TestContext } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { openSqlite } from '@streammyreels/db';
import { downloadSchema } from '@streammyreels/shared';
import { createApp } from '../src/api/index.ts';
import type { Downloader } from '../src/download/downloader.ts';
import { type LinkReader, Worker } from '../src/download/index.ts';
import { UserSettings } from '../src/settings/index.ts';
import { LocalStorage } from '../src/storage/index.ts';
import { Follower } from '../src/subscriptions/index.ts';

export const fakeDownload: Downloader['download'] = async (url, folder) => {
  if (url.includes('bad')) throw new Error('ERROR: no video');
  const file = join(folder, 'video.mp4');
  const content = url.includes('empty') ? '' : '0123456789';
  await writeFile(file, url.includes('sound') ? 'sound' : content);
  return { title: 'A title', file };
};

export async function setup(
  t: TestContext,
  download = fakeDownload,
  read: LinkReader['read'] = async () => {
    throw new Error('No such link');
  },
) {
  const dir = await mkdtemp(join(tmpdir(), 'streammyreels-'));
  const database = await openSqlite(join(dir, 'test.db'));
  const { store } = database;
  const storage = new LocalStorage(join(dir, 'videos'));
  const stop = new AbortController();
  const userSettings = new UserSettings(database.settings, {
    activeDownloads: 1,
    quality: 'best',
    view: 'cards',
    checkEveryMinutes: 60,
  });
  const worker = new Worker({
    store,
    storage,
    downloader: { download },
    checker: {
      async check(file) {
        if (!(await readFile(file, 'utf8'))) throw new Error('Not a video');
        return 5;
      },
    },
    thumbnailer: {
      async create(video, target) {
        if ((await readFile(video, 'utf8')) === 'sound') throw Error('none');
        await writeFile(target, 'jpeg');
      },
    },
    transcripts: database.transcripts,
    transcriptReader: {
      async read(url) {
        if (url.includes('silent')) throw new Error('ERROR: none');
        return [
          { start: 1, text: 'Hello from the' },
          { start: 4.5, text: 'Café by the sea' },
        ];
      },
    },
    tempDir: join(dir, 'tmp'),
    userSettings,
    signal: stop.signal,
    pollMs: 5,
  }).run();
  const links = { read };
  const follower = new Follower({
    ...database,
    storage,
    links,
    userSettings,
    signal: stop.signal,
    pollMs: 5,
  }).run();
  t.after(async () => {
    stop.abort();
    await Promise.all([worker, follower]);
    database.close();
    await rm(dir, { recursive: true });
  });
  const app = createApp({ ...database, storage, links, userSettings });
  const send = (method: string, path: string, body: unknown) =>
    app.request(`/api${path}`, {
      method,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  const add = (url: string) => send('POST', '/downloads', { url });
  const settled = async () => {
    for (let i = 0; i < 400; i++) {
      const res = await app.request('/api/downloads');
      const rows = downloadSchema.array().parse(await res.json());
      if (rows.every((r) => r.status !== 'queued' && r.status !== 'running')) {
        return rows;
      }
      await sleep(5);
    }
    throw new Error('Downloads did not finish');
  };
  const videos = () => readdir(join(dir, 'videos', 'local')).catch(() => []);
  return {
    app,
    store,
    versions: database.versions,
    send,
    add,
    settled,
    videos,
  };
}
