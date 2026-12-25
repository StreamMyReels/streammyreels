import { downloadStatuses, sourceKinds } from '@streammyreels/shared';
import {
  bigint,
  boolean,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// Keep in step with sqlite.ts: same tables, same column names.

export const subscriptions = pgTable(
  'subscriptions',
  {
    id: text().primaryKey(),
    ownerId: text('owner_id').notNull(),
    url: text().notNull(),
    kind: text({ enum: sourceKinds }).notNull(),
    title: text().notNull(),
    keep: integer(),
    /** Whether to look for new videos and versions. */
    followed: boolean().notNull(),
    /** Whether its downloads wait. */
    paused: boolean().notNull().default(false),
    /** Counts the changes, to notice one that happens during a check. */
    revision: integer().notNull().default(0),
    error: text(),
    checkedAt: timestamp('checked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [uniqueIndex('subscriptions_url_idx').on(t.ownerId, t.url)],
);

export const downloads = pgTable(
  'downloads',
  {
    id: text().primaryKey(),
    ownerId: text('owner_id').notNull(),
    url: text().notNull(),
    title: text(),
    status: text({ enum: downloadStatuses }).notNull().default('queued'),
    progress: integer().notNull().default(0),
    totalBytes: bigint('total_bytes', { mode: 'number' }),
    secondsLeft: integer('seconds_left'),
    channel: text(),
    duration: integer(),
    /** Empty for a single video. */
    subscriptionId: text('subscription_id').references(() => subscriptions.id, {
      onDelete: 'cascade',
    }),
    watchedAt: timestamp('watched_at', { withTimezone: true }),
    /** Where playing goes on, in seconds. */
    position: integer().notNull().default(0),
    /** Empty for the latest version. */
    version: integer(),
    /** The download that gets a version number once this one is done. */
    replacesId: text('replaces_id'),
    /** Names the latest try, so that an older one cannot interfere. */
    attempt: text(),
    /** Whether the user asked for this video of a channel or playlist. */
    chosen: boolean().notNull().default(false),
    sourceCheckedAt: timestamp('source_checked_at', { withTimezone: true }),
    goneAt: timestamp('gone_at', { withTimezone: true }),
    storageKey: text('storage_key'),
    error: text(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('downloads_owner_idx').on(t.ownerId, t.createdAt),
    index('downloads_url_idx').on(t.ownerId, t.url),
    index('downloads_status_idx').on(t.status, t.createdAt),
  ],
);

/** What is said in a video. */
export const transcripts = pgTable('transcripts', {
  downloadId: text('download_id')
    .primaryKey()
    .references(() => downloads.id, { onDelete: 'cascade' }),
  /** The lines, as JSON. */
  lines: text().notNull(),
  /** All words in their simple form, to search in. */
  words: text().notNull(),
});

export const settings = pgTable(
  'settings',
  {
    ownerId: text('owner_id').notNull(),
    key: text().notNull(),
    value: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.ownerId, t.key] })],
);

/** Videos that a subscription has added, also if they were removed since. */
export const subscriptionVideos = pgTable(
  'subscription_videos',
  {
    subscriptionId: text('subscription_id')
      .notNull()
      .references(() => subscriptions.id, { onDelete: 'cascade' }),
    url: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.subscriptionId, t.url] })],
);

export const lists = pgTable(
  'lists',
  {
    id: text().primaryKey(),
    ownerId: text('owner_id').notNull(),
    name: text().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('lists_owner_idx').on(t.ownerId, t.createdAt)],
);

export const listItems = pgTable(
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
