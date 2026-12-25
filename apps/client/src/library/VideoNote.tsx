import type { Download } from '@streammyreels/shared';
import { Label } from '../ui';
import { videoNote } from '../video';

/** The line under the name of a video, or why it failed. */
export function VideoNote({ item }: { item: Download }) {
  return item.error ? (
    <Label tone="danger" numberOfLines={4}>
      {item.error}
    </Label>
  ) : (
    <Label kind="note" numberOfLines={1}>
      {videoNote(item)}
    </Label>
  );
}
