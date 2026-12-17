import { StyleSheet, Text } from 'react-native';
import { fonts, useTheme } from '../theme';

interface Props {
  text: string;
  tone?: 'news' | 'quiet' | 'danger';
}

/** A short mark on a card. */
export function Pill({ text, tone = 'quiet' }: Props) {
  const { colors } = useTheme();
  const look = {
    news: { backgroundColor: colors.blue, color: colors.onBlue },
    quiet: { backgroundColor: colors.raised, color: colors.text },
    danger: { backgroundColor: colors.raised, color: colors.danger },
  }[tone];
  return <Text style={[styles.pill, look]}>{text}</Text>;
}

const styles = StyleSheet.create({
  pill: {
    overflow: 'hidden',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
    fontSize: 13,
    fontFamily: fonts.bold,
  },
});
