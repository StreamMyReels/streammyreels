import type { Download } from '@streammyreels/shared';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { thumbnailUrl } from '../api';
import { useTheme } from '../theme';
import { Icon } from '../ui';

interface Props {
  item: Download;
  name: string;
  onPlay: () => void;
}

/** The thumbnail with a play button, or how far the download is. */
export function VideoPicture({ item, name, onPlay }: Props) {
  const { colors } = useTheme();
  const [missing, setMissing] = useState(false);
  const [hovered, setHovered] = useState(false);
  const frame = [styles.picture, { backgroundColor: colors.placeholder }];

  if (item.status !== 'done') {
    return (
      <View style={frame}>
        {item.status === 'running' ? (
          <ActivityIndicator color={colors.text} />
        ) : (
          <Icon name="film" color={colors.muted} size={32} />
        )}
        <Text style={[styles.status, { color: colors.text }]}>
          {{ queued: 'Waiting', running: 'Downloading', failed: 'Failed' }[
            item.status
          ] ?? ''}
        </Text>
      </View>
    );
  }
  return (
    <Pressable
      role="button"
      aria-label={`Play ${name}`}
      onPress={onPlay}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={frame}
    >
      {missing ? null : (
        <Image
          source={{ uri: thumbnailUrl(item.id) }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          alt=""
          onError={() => setMissing(true)}
        />
      )}
      <View
        style={[
          styles.play,
          { backgroundColor: colors.accent },
          hovered && styles.playHovered,
        ]}
      >
        <Icon name="play" color={colors.onAccent} size={24} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  picture: {
    width: '100%',
    aspectRatio: 16 / 9,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  status: { fontSize: 14, fontWeight: '600' },
  play: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playHovered: { transform: [{ scale: 1.12 }] },
});
