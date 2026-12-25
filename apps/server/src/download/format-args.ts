import type { Quality } from '@streammyreels/shared';

/**
 * Tells yt-dlp which file to get. Formats that every browser and phone can
 * play come first, if there are any.
 */
export function formatArgs(quality: Quality): string[] {
  if (quality === 'sound') {
    // Some sites have no sound of its own: then the whole video comes.
    return ['--format', 'ba[ext=m4a]/ba/b', '--format-sort', 'acodec:aac'];
  }
  // A number prefers the largest picture up to it, or else the next larger.
  const size = quality === 'best' ? 'res' : `res:${quality}`;
  return [
    '--format-sort',
    `vcodec:h264,${size},acodec:aac`,
    '--merge-output-format',
    'mp4',
  ];
}
