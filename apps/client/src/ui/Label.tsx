import { StyleSheet, Text, type TextProps } from 'react-native';
import { fonts, useTheme } from '../theme';

interface Props extends TextProps {
  /** title: a page. section: a part of it. name: one thing. note: details. */
  kind?: 'title' | 'section' | 'name' | 'text' | 'note';
  tone?: 'text' | 'muted' | 'danger';
}

// Tall enough for scripts with signs above and below, such as Arabic or Thai.
const looks = {
  title: { fontFamily: fonts.heading, fontSize: 32, lineHeight: 44 },
  section: { fontFamily: fonts.heading, fontSize: 22, lineHeight: 31 },
  name: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 23 },
  text: { fontFamily: fonts.text, fontSize: 15, lineHeight: 23 },
  note: { fontFamily: fonts.mono, fontSize: 13, lineHeight: 20 },
};

/** All text of the app, in its fonts and colors. */
export function Label({ kind = 'text', tone, style, ...rest }: Props) {
  const { colors } = useTheme();
  const color = colors[tone ?? (kind === 'note' ? 'muted' : 'text')];
  const heading = { title: 1, section: 2 }[kind as string];
  return (
    <Text
      {...(heading && { role: 'heading', 'aria-level': heading })}
      {...rest}
      style={[styles.text, looks[kind], { color }, style]}
    />
  );
}

const styles = StyleSheet.create({
  // Names in all languages start where the rest of the app does. The words
  // themselves still run in their own direction.
  text: { textAlign: 'left' },
});
