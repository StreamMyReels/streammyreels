import { downloadStatuses } from '@streammyreels/shared';
import {
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

// Keep in step with sqlite.ts: same tables, same column names.

export const downloads = pgTable(
  'downloads',
  {
    id: text().primaryKey(),
    ownerId: text('owner_id').notNull(),
    url: text().notNull(),
    title: text(),
    status: text({ enum: downloadStatuses }).notNull().default('queued'),
    storageKey: text('storage_key'),
    error: text(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('downloads_owner_idx').on(t.ownerId, t.createdAt),
    index('downloads_status_idx').on(t.status, t.createdAt),
  ],
);

export const settings = pgTable(
  'settings',
  {
    ownerId: text('owner_id').notNull(),
    key: text().notNull(),
    value: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.ownerId, t.key] })],
);
