import type { Download } from '@streammyreels/shared';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';
import { Button } from '../ui';
import { VideoPicture } from './VideoPicture';

interface Props {
  item: Download;
  playing: boolean;
  onPlay: () => void;
  onRemove: () => void;
}

export function VideoCard({ item, playing, onPlay, onRemove }: Props) {
  const { colors } = useTheme();
  const [confirming, setConfirming] = useState(false);
  const name = item.title ?? item.url;
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: playing ? colors.accent : colors.border,
        },
      ]}
    >
      <VideoPicture item={item} name={name} onPlay={onPlay} />
      <View style={styles.body}>
        <View style={styles.text}>
          <Text
            style={[styles.title, { color: colors.text }]}
            numberOfLines={2}
          >
            {name}
          </Text>
          {item.error ? (
            <Text style={{ color: colors.danger }} numberOfLines={4}>
              {item.error}
            </Text>
          ) : (
            <Text style={{ color: colors.muted }}>
              {new Date(item.createdAt).toLocaleDateString(undefined, {
                dateStyle: 'medium',
              })}
            </Text>
          )}
        </View>
        {confirming ? null : (
          <Button
            icon="bin"
            label="Remove"
            describe={`Remove ${name}`}
            onPress={() => setConfirming(true)}
          />
        )}
      </View>
      {confirming ? (
        <View style={styles.confirm}>
          <Button label="Keep" onPress={() => setConfirming(false)} />
          <Button
            kind="danger"
            label="Remove"
            describe={`Remove ${name} for good`}
            onPress={onRemove}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  body: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 10,
    paddingLeft: 14,
    paddingRight: 6,
    gap: 4,
  },
  text: { flex: 1, minWidth: 0, gap: 4, paddingTop: 2 },
  title: { fontSize: 16, fontWeight: '600', lineHeight: 21 },
  confirm: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 6,
    paddingBottom: 6,
  },
});
