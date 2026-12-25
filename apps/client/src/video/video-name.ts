import type { Download } from '@streammyreels/shared';

const siteOf = (url: string) => new URL(url).hostname.replace(/^www\./, '');

/** What to call a video. Never its link. */
export function videoName({ title, status, url }: Download): string {
  if (title) return title;
  return status === 'failed'
    ? `Video from ${siteOf(url)}`
    : `Finding the name on ${siteOf(url)}…`;
}
