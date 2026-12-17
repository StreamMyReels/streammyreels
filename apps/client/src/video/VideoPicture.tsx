import type { Download } from '@streammyreels/shared';
import { useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { DownloadStream, useSpring } from '../motion';
import { fonts, useTheme } from '../theme';
import { Icon, Label } from '../ui';
import { formatDuration } from './format';
import { Thumbnail } from './Thumbnail';
import { videoName } from './video-name';

/** The thumbnail with a play button, or how far the download is. */
export function VideoPicture(props: { item: Download; onPlay: () => void }) {
  const { item, onPlay } = props;
  const { colors } = useTheme();
  const [hovered, setHovered] = useState(false);
  const scale = useSpring(hovered ? 1.16 : 1);

  if (item.status === 'failed') {
    return (
      <View style={[styles.picture, { backgroundColor: colors.raised }]}>
        <Icon name="film" color={colors.muted} size={32} />
        <Label kind="name">Failed</Label>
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
          { backgroundColor: colors.fill, transform: [{ scale }] },
        ]}
      >
        <Icon name="play" color={colors.onFill} size={24} />
      </Animated.View>
      {item.duration ? (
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
