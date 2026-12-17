import type { Lookup } from '@streammyreels/shared';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import { Button, Icon, Label } from '../ui';

interface Props {
  videos: Lookup['videos'];
  busy: boolean;
  onDownload: (videos: Lookup['videos']) => void;
}

/** Picks some videos of a channel or playlist. */
export function ChooseVideos({ videos, busy, onDownload }: Props) {
  const { colors } = useTheme();
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const toggle = (url: string) => {
    const next = new Set(chosen);
    if (!next.delete(url)) next.add(url);
    setChosen(next);
  };
  return (
    <View style={styles.choose}>
      <FlatList
        data={videos}
        extraData={chosen}
        keyExtractor={(video) => video.url}
        style={[styles.list, { borderColor: colors.border }]}
        nestedScrollEnabled
        renderItem={({ item }) => {
          const on = chosen.has(item.url);
          return (
            <Pressable
              role="checkbox"
              aria-checked={on}
              aria-label={item.title ?? 'Video without a name'}
              onPress={() => toggle(item.url)}
              style={[styles.row, on && { backgroundColor: colors.raised }]}
            >
              <View
                style={[
                  styles.box,
                  { borderColor: on ? colors.fill : colors.fieldBorder },
                  on && { backgroundColor: colors.fill },
                ]}
              >
                {on ? (
                  <Icon name="check" color={colors.onFill} size={16} />
                ) : null}
              </View>
              <Label style={styles.name} numberOfLines={1}>
                {item.title ?? 'Video without a name'}
              </Label>
            </Pressable>
          );
        }}
      />
      <View style={styles.actions}>
        <Button
          kind="primary"
          label={`Download ${chosen.size || 'chosen'}`}
          disabled={busy || chosen.size === 0}
          onPress={() => onDownload(videos.filter((v) => chosen.has(v.url)))}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  choose: { gap: 12 },
  list: { maxHeight: 340, borderWidth: 1, borderRadius: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
    paddingHorizontal: 12,
  },
  box: {
    width: 22,
    height: 22,
    borderWidth: 1.5,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { flex: 1 },
  actions: { flexDirection: 'row' },
});
