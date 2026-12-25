import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import { Icon, Label } from '../ui';
import { formatDuration } from '../video';
import type { Choice } from './choice';

interface Props {
  video: Choice;
  on: boolean;
  height: number;
  onPress: () => void;
}

/** One video, with a box to check. */
export function ChoiceRow({ video, on, height, onPress }: Props) {
  const { colors } = useTheme();
  const name = video.title ?? 'Video without a name';
  return (
    <Pressable
      role="checkbox"
      aria-checked={on}
      aria-label={name}
      onPress={onPress}
      style={[styles.row, { height }, on && { backgroundColor: colors.raised }]}
    >
      <View
        style={[
          styles.box,
          { borderColor: on ? colors.fill : colors.fieldBorder },
          on && { backgroundColor: colors.fill },
        ]}
      >
        {on ? <Icon name="check" color={colors.onFill} size={16} /> : null}
      </View>
      <Label style={styles.name} numberOfLines={1}>
        {name}
      </Label>
      {video.duration === null ? null : (
        <Label tone="muted">{formatDuration(video.duration)}</Label>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
});
