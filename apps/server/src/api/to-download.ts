import type { DownloadRow } from '@streammyreels/db';
import { type Download, downloadSchema } from '@streammyreels/shared';

/** What the API shows of a download. */
export const toDownload = (row: DownloadRow): Download =>
  downloadSchema.parse({
    ...row,
    createdAt: row.createdAt.toISOString(),
    goneAt: row.goneAt?.toISOString() ?? null,
    watchedAt: row.watchedAt?.toISOString() ?? null,
  });
