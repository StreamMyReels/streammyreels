import { StyleSheet, View } from 'react-native';
import { Rise } from '../motion';
import { useTheme } from '../theme';
import { Label } from './Label';

/** In place of content that is not there yet. */
export function Empty({ title, hint }: { title: string; hint: string }) {
  const { colors } = useTheme();
  return (
    <Rise>
      <View style={[styles.empty, { borderColor: colors.border }]}>
        <Label kind="section" aria-level={3}>
          {title}
        </Label>
        <Label tone="muted" style={styles.hint}>
          {hint}
        </Label>
      </View>
    </Rise>
  );
}

const styles = StyleSheet.create({
  empty: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 56,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 16,
  },
  hint: { textAlign: 'center' },
});
