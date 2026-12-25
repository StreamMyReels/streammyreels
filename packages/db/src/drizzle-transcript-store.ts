import {
  type SearchResult,
  simpleText,
  type TranscriptLine,
  transcriptLineSchema,
} from '@streammyreels/shared';
import { and, desc, eq, sql } from 'drizzle-orm';
import type { SqliteRemoteDatabase } from 'drizzle-orm/sqlite-proxy';
import { findLines, wordsOf } from './find-lines.ts';
import type * as schema from './sqlite.ts';
import type { TranscriptStore } from './transcript-store.ts';

type Tables = Pick<typeof schema, 'downloads' | 'transcripts'>;

const MAX_VIDEOS = 50;
const MAX_LINES = 5;

const parse = (lines: string): TranscriptLine[] =>
  transcriptLineSchema.array().parse(JSON.parse(lines));

/**
 * Looks through the plain text of all transcripts. Unlike an index of words,
 * this also works in languages without spaces, such as Chinese.
 */
export class DrizzleTranscriptStore implements TranscriptStore {
  readonly #db: SqliteRemoteDatabase;
  readonly #tables: Tables;

  constructor(db: SqliteRemoteDatabase, tables: Tables) {
    this.#db = db;
    this.#tables = tables;
  }

  async save(downloadId: string, lines: TranscriptLine[]): Promise<void> {
    const { transcripts } = this.#tables;
    const values = { lines: JSON.stringify(lines), words: wordsOf(lines) };
    await this.#db
      .insert(transcripts)
      .values({ downloadId, ...values })
      .onConflictDoUpdate({ target: transcripts.downloadId, set: values });
  }

  async get(
    ownerId: string,
    downloadId: string,
  ): Promise<TranscriptLine[] | undefined> {
    const { downloads, transcripts } = this.#tables;
    const [row] = await this.#db
      .select({ lines: transcripts.lines })
      .from(transcripts)
      .innerJoin(downloads, eq(downloads.id, transcripts.downloadId))
      .where(and(eq(downloads.ownerId, ownerId), eq(downloads.id, downloadId)));
    return row && parse(row.lines);
  }

  async search(ownerId: string, text: string): Promise<SearchResult[]> {
    const { downloads, transcripts } = this.#tables;
    const words = simpleText(text);
    if (!words) return [];
    const pattern = `%${words.replace(/[\\%_]/g, '\\$&')}%`;
    const rows = await this.#db
      .select({ downloadId: downloads.id, lines: transcripts.lines })
      .from(transcripts)
      .innerJoin(downloads, eq(downloads.id, transcripts.downloadId))
      .where(
        and(
          eq(downloads.ownerId, ownerId),
          eq(downloads.status, 'done'),
          sql`${transcripts.words} like ${pattern} escape '\\'`,
        ),
      )
      .orderBy(desc(downloads.createdAt))
      .limit(MAX_VIDEOS);
    return rows.map(({ downloadId, lines }) => ({
      downloadId,
      lines: findLines(parse(lines), words, MAX_LINES),
    }));
  }
}
