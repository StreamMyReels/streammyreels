import type { Download } from '@streammyreels/shared';
import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { fileUrl, markWatched } from '../api';
import { Rise } from '../motion';
import { useTheme } from '../theme';
import { Button, Label, usePage } from '../ui';
import { VersionPicker } from './VersionPicker';
import { versionsOf } from './versions-of';
import { videoName } from './video-name';

interface Props {
  item: Download;
  /** All of the library, to find other versions. */
  downloads: Download[];
  onVersion: (version: Download) => void;
  onClose: () => void;
  /** Called at the end of the video. */
  onEnd?: () => void;
}

export function Player(props: Props) {
  const { item, downloads, onVersion, onClose, onEnd } = props;
  const { colors } = useTheme();
  const { height } = usePage();
  const player = useVideoPlayer(fileUrl(item.id));
  // On the web, play() does nothing until the view is on screen.
  useEffect(() => player.play(), [player]);
  useEffect(() => {
    // Only for the "new" marks: playing works without it.
    markWatched(item.id).catch(() => {});
  }, [item.id]);
  useEventListener(player, 'playToEnd', () => onEnd?.());
  return (
    <Rise>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <VideoView
          player={player}
          // The whole picture and its name fit on the screen.
          style={[styles.video, { maxHeight: height * 0.72 }]}
          nativeControls
        />
        <View style={styles.bar}>
          <Label kind="section" style={styles.title} numberOfLines={2}>
            {videoName(item)}
          </Label>
          <Button icon="close" label="Close player" onPress={onClose} />
        </View>
        <VersionPicker
          item={item}
          versions={versionsOf(item, downloads)}
          onPlay={onVersion}
        />
      </View>
    </Rise>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  video: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingLeft: 16,
    paddingRight: 8,
  },
  title: { flex: 1 },
});
