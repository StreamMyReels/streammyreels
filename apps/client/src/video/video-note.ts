import type { Download } from '@streammyreels/shared';
import { formatPart, formatTimeLeft } from './format';

/** The line under the name of a video. */
export function videoNote(item: Download): string {
  const { status, progress, totalBytes, secondsLeft, channel } = item;
  if (status === 'running') {
    if (progress === 99) return 'Almost done';
    const parts = [
      totalBytes ? formatPart(progress, totalBytes) : 'Starting',
      secondsLeft ? formatTimeLeft(secondsLeft) : '',
    ];
    return parts.filter(Boolean).join(', ');
  }
  if (status === 'ignored') return 'Not downloaded';
  if (status === 'queued') return 'Waiting for its turn';
  const date = new Date(item.createdAt).toLocaleDateString(undefined, {
    dateStyle: 'medium',
  });
  // The marks keep a name that runs from the right apart from the date, and
  // the line itself running from the left.
  return channel ? `\u200e\u2068${channel}\u2069, ${date}` : date;
}
