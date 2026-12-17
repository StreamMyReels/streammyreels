import type { Download } from '@streammyreels/shared';

/** What sets a video apart: an old version, or one that only exists here. */
export function videoMarks(item: Download): string[] {
  return [
    item.version ? `Version ${item.version}` : '',
    item.goneAt ? 'Deleted at source' : '',
  ].filter(Boolean);
}
