import type { Download } from '@streammyreels/shared';
import { useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { DownloadStream, useSpring } from '../motion';
import { fonts, useTheme } from '../theme';
import { Icon, Label } from '../ui';
import { formatDuration } from './format';
import { Thumbnail } from './Thumbnail';
import { videoName } from './video-name';

interface Props {
  item: Download;
  onPlay: () => void;
  /** For a picture in a row. */
  small?: boolean;
}

/** The thumbnail with a play button, or how far the download is. */
export function VideoPicture({ item, onPlay, small }: Props) {
  const { colors } = useTheme();
  const [hovered, setHovered] = useState(false);
  const scale = useSpring(hovered ? 1.16 : 1);

  if (item.status === 'failed' || item.status === 'ignored') {
    return (
      <View style={[styles.picture, { backgroundColor: colors.raised }]}>
        <Icon name="film" color={colors.muted} size={small ? 20 : 32} />
        <Label kind="name" tone="muted">
          {item.status === 'failed' ? 'Failed' : 'Ignored'}
        </Label>
      </View>
    );
  }
  if (item.status !== 'done') {
    return (
      <View style={[styles.picture, { backgroundColor: colors.background }]}>
        <DownloadStream
          {...(item.status === 'running' && { progress: item.progress })}
        />
      </View>
    );
  }
  return (
    <Pressable
      role="button"
      aria-label={`Play ${videoName(item)}`}
      onPress={onPlay}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={[styles.picture, { backgroundColor: colors.raised }]}
    >
      <Thumbnail id={item.id} />
      <Animated.View
        style={[
          styles.play,
          small && styles.smallPlay,
          { backgroundColor: colors.fill, transform: [{ scale }] },
        ]}
      >
        <Icon name="play" color={colors.onFill} size={small ? 16 : 24} />
      </Animated.View>
      {item.duration && item.position > 0 ? (
        <View
          role="img"
          aria-label={`Stopped at ${formatDuration(item.position)}`}
          style={[
            styles.position,
            {
              width: `${Math.min(100, (100 * item.position) / item.duration)}%`,
              backgroundColor: colors.accent,
            },
          ]}
        />
      ) : null}
      {item.duration && !small ? (
        <Text style={styles.duration}>{formatDuration(item.duration)}</Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  picture: {
    width: '100%',
    aspectRatio: 16 / 9,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    gap: 8,
  },
  play: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  position: { position: 'absolute', left: 0, bottom: 0, height: 4 },
  smallPlay: { width: 30, height: 30, borderRadius: 15 },
  duration: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#12111cd9',
    color: '#ffffff',
    fontFamily: fonts.mono,
    fontSize: 12,
  },
});
