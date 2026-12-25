import type { Download, VideoList } from '@streammyreels/shared';

/** What a video needs to be shown, as a card or as a row. */
export interface VideoProps {
  item: Download;
  index: number;
  lists: VideoList[];
  playing: boolean;
  onPlay: () => void;
  /** For a video that was only listed. */
  onDownload?: () => void;
  onRemove: () => void;
  onChanged: () => Promise<void>;
}
