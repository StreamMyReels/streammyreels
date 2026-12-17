import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

export function EmptyLibrary() {
  const { colors } = useTheme();
  return (
    <View style={[styles.empty, { borderColor: colors.border }]}>
      <Text style={[styles.emptyTitle, { color: colors.text }]}>
        No videos yet
      </Text>
      <Text style={{ color: colors.muted }}>
        Paste a link above to download your first one.
      </Text>
    </View>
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
    borderRadius: 14,
  },
  emptyTitle: { fontSize: 18, fontWeight: '600' },
});
