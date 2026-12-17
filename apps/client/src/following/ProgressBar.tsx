import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';

/** How many of a subscription's videos have arrived. */
export function ProgressBar({ part }: { part: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.bar, { backgroundColor: colors.lane }]}>
      <View
        style={[
          styles.bar,
          { width: `${part * 100}%`, backgroundColor: colors.accent },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({ bar: { height: 5, borderRadius: 3 } });
