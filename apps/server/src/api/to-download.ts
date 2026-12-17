import type { DownloadRow } from '@streammyreels/db';
import type { Download } from '@streammyreels/shared';

/** What the API shows of a download. */
export const toDownload = (row: DownloadRow): Download => ({
  id: row.id,
  url: row.url,
  title: row.title,
  status: row.status,
  error: row.error,
  createdAt: row.createdAt.toISOString(),
});
