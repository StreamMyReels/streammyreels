import type { Download, VideoList } from '@streammyreels/shared';
import { ChooseVideos } from '../choose';
import { AlertText, Label, Sheet } from '../ui';
import { videoName } from '../video';

interface Props {
  list: VideoList;
  downloads: Download[];
  busy: boolean;
  error: string;
  onAdd: (ids: string[]) => void;
  onClose: () => void;
}

/** Puts videos of the library into a list. */
export function AddVideos(props: Props) {
  const { list, downloads, busy, error, onAdd, onClose } = props;
  const inList = new Set(list.downloadIds);
  const others = downloads.filter(
    (d) =>
      d.version === null &&
      d.status !== 'failed' &&
      d.status !== 'ignored' &&
      !inList.has(d.id),
  );
  return (
    <Sheet title={`Add to ${list.name}`} onClose={onClose}>
      {others.length > 0 ? (
        <ChooseVideos
          videos={others.map((d) => ({
            key: d.id,
            title: videoName(d),
            duration: d.duration,
          }))}
          action="Add"
          busy={busy}
          onChoose={onAdd}
        />
      ) : (
        <Label tone="muted">
          {downloads.length > 0
            ? 'All your videos are in this list already.'
            : 'You have no videos yet. Download some in the Videos tab first.'}
        </Label>
      )}
      <AlertText text={error} />
    </Sheet>
  );
}
