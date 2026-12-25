import type { Download } from '@streammyreels/shared';
import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { fileUrl } from '../api';
import { Rise } from '../motion';
import { useTheme } from '../theme';
import { Button, Label, usePage } from '../ui';
import { Transcript } from './Transcript';
import { useResume } from './use-resume';
import { VersionPicker } from './VersionPicker';
import { versionsOf } from './versions-of';
import { videoName } from './video-name';

interface Props {
  item: Download;
  /** All of the library, to find other versions. */
  downloads: Download[];
  /** In seconds. Otherwise it goes on where it was left. */
  startAt?: number | undefined;
  onVersion: (version: Download) => void;
  onClose: () => void;
  /** Called at the end of the video. */
  onEnd?: () => void;
}

export function Player(props: Props) {
  const { item, downloads, startAt, onVersion, onClose, onEnd } = props;
  const { colors } = useTheme();
  const { height } = usePage();
  const player = useVideoPlayer(fileUrl(item.id));
  const seconds = useResume(player, item, startAt);
  const [reading, setReading] = useState(false);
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
          <Button
            icon="transcript"
            label={reading ? 'Hide transcript' : 'Show transcript'}
            pressed={reading}
            onPress={() => setReading(!reading)}
          />
          <Button icon="close" label="Close player" onPress={onClose} />
        </View>
        {reading ? (
          <Transcript
            id={item.id}
            seconds={seconds}
            onSeek={(to) => {
              player.currentTime = to;
              player.play();
            }}
          />
        ) : null}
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
