import type { Download } from '@streammyreels/shared';

/** All versions of a video that can be played, the latest first. */
export function versionsOf(item: Download, downloads: Download[]): Download[] {
  const same = downloads.filter(
    (d) =>
      d.url === item.url &&
      // A channel and a single video may hold the same link.
      d.subscriptionId === item.subscriptionId &&
      d.status === 'done',
  );
  // The same link added twice does not make versions.
  if (!same.some((d) => d.version)) return [];
  return same.sort(
    (a, b) => (b.version ?? Number.MAX_VALUE) - (a.version ?? Number.MAX_VALUE),
  );
}
