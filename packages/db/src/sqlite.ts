import { downloadStatuses, sourceKinds } from '@streammyreels/shared';
import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

// Keep in step with postgres.ts: same tables, same column names.

export const subscriptions = sqliteTable(
  'subscriptions',
  {
    id: text().primaryKey(),
    ownerId: text('owner_id').notNull(),
    url: text().notNull(),
    kind: text({ enum: sourceKinds }).notNull(),
    title: text().notNull(),
    keep: integer(),
    /** Whether to look for new videos and versions. */
    followed: integer({ mode: 'boolean' }).notNull(),
    /** Whether its downloads wait. */
    paused: integer({ mode: 'boolean' }).notNull().default(false),
    /** Counts the changes, to notice one that happens during a check. */
    revision: integer().notNull().default(0),
    error: text(),
    checkedAt: integer('checked_at', { mode: 'timestamp_ms' }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (t) => [uniqueIndex('subscriptions_url_idx').on(t.ownerId, t.url)],
);

export const downloads = sqliteTable(
  'downloads',
  {
    id: text().primaryKey(),
    ownerId: text('owner_id').notNull(),
    url: text().notNull(),
    title: text(),
    status: text({ enum: downloadStatuses }).notNull().default('queued'),
    progress: integer().notNull().default(0),
    totalBytes: integer('total_bytes'),
    secondsLeft: integer('seconds_left'),
    channel: text(),
    duration: integer(),
    /** Empty for a single video. */
    subscriptionId: text('subscription_id').references(() => subscriptions.id, {
      onDelete: 'cascade',
    }),
    watchedAt: integer('watched_at', { mode: 'timestamp_ms' }),
    /** Where playing goes on, in seconds. */
    position: integer().notNull().default(0),
    /** Empty for the latest version. */
    version: integer(),
    /** The download that gets a version number once this one is done. */
    replacesId: text('replaces_id'),
    /** Names the latest try, so that an older one cannot interfere. */
    attempt: text(),
    /** Whether the user asked for this video of a channel or playlist. */
    chosen: integer({ mode: 'boolean' }).notNull().default(false),
    sourceCheckedAt: integer('source_checked_at', { mode: 'timestamp_ms' }),
    goneAt: integer('gone_at', { mode: 'timestamp_ms' }),
    storageKey: text('storage_key'),
    error: text(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (t) => [
    index('downloads_owner_idx').on(t.ownerId, t.createdAt),
    index('downloads_url_idx').on(t.ownerId, t.url),
    index('downloads_status_idx').on(t.status, t.createdAt),
  ],
);

/** What is said in a video. */
export const transcripts = sqliteTable('transcripts', {
  downloadId: text('download_id')
    .primaryKey()
    .references(() => downloads.id, { onDelete: 'cascade' }),
  /** The lines, as JSON. */
  lines: text().notNull(),
  /** All words in their simple form, to search in. */
  words: text().notNull(),
});

export const settings = sqliteTable(
  'settings',
  {
    ownerId: text('owner_id').notNull(),
    key: text().notNull(),
    value: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.ownerId, t.key] })],
);

/** Videos that a subscription has added, also if they were removed since. */
export const subscriptionVideos = sqliteTable(
  'subscription_videos',
  {
    subscriptionId: text('subscription_id')
      .notNull()
      .references(() => subscriptions.id, { onDelete: 'cascade' }),
    url: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.subscriptionId, t.url] })],
);

export const lists = sqliteTable(
  'lists',
  {
    id: text().primaryKey(),
    ownerId: text('owner_id').notNull(),
    name: text().notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (t) => [index('lists_owner_idx').on(t.ownerId, t.createdAt)],
);

export const listItems = sqliteTable(
  'list_items',
  {
    listId: text('list_id')
      .notNull()
      .references(() => lists.id, { onDelete: 'cascade' }),
    downloadId: text('download_id')
      .notNull()
      .references(() => downloads.id, { onDelete: 'cascade' }),
    position: integer().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.listId, t.downloadId] }),
    index('list_items_download_idx').on(t.downloadId),
  ],
);
