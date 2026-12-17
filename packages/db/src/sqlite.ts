import { downloadStatuses } from '@streammyreels/shared';
import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
} from 'drizzle-orm/sqlite-core';

// Keep in step with postgres.ts: same tables, same column names.

export const downloads = sqliteTable(
  'downloads',
  {
    id: text().primaryKey(),
    ownerId: text('owner_id').notNull(),
    url: text().notNull(),
    title: text(),
    status: text({ enum: downloadStatuses }).notNull().default('queued'),
    storageKey: text('storage_key'),
    error: text(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (t) => [
    index('downloads_owner_idx').on(t.ownerId, t.createdAt),
    index('downloads_status_idx').on(t.status, t.createdAt),
  ],
);

export const settings = sqliteTable(
  'settings',
  {
    ownerId: text('owner_id').notNull(),
    key: text().notNull(),
    value: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.ownerId, t.key] })],
);
