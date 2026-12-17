import type { lists } from './sqlite.ts';

export type ListRow = typeof lists.$inferSelect & { downloadIds: string[] };
