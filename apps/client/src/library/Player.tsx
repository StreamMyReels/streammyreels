import type { Download } from '@streammyreels/shared';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { fileUrl } from '../api';
import { useTheme } from '../theme';
import { Button } from '../ui';

export function Player(props: { item: Download; onClose: () => void }) {
  const { item, onClose } = props;
  const { colors } = useTheme();
  const player = useVideoPlayer(fileUrl(item.id));
  // On the web, play() does nothing until the view is on screen.
  useEffect(() => player.play(), [player]);
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <VideoView player={player} style={styles.video} nativeControls />
      <View style={styles.bar}>
        <Text
          role="heading"
          aria-level={2}
          style={[styles.title, { color: colors.text }]}
          numberOfLines={2}
        >
          {item.title}
        </Text>
        <Button icon="close" label="Close player" onPress={onClose} />
      </View>
    </View>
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
  title: { flex: 1, fontSize: 18, fontWeight: '600' },
});
