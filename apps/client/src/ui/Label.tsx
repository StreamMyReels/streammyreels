import { Text, type TextProps } from 'react-native';
import { fonts, useTheme } from '../theme';

interface Props extends TextProps {
  /** title: a page. section: a part of it. name: one thing. note: details. */
  kind?: 'title' | 'section' | 'name' | 'text' | 'note';
  tone?: 'text' | 'muted' | 'danger';
}

const looks = {
  title: { fontFamily: fonts.heading, fontSize: 32, lineHeight: 38 },
  section: { fontFamily: fonts.heading, fontSize: 22, lineHeight: 28 },
  name: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 21 },
  text: { fontFamily: fonts.text, fontSize: 15, lineHeight: 22 },
  note: { fontFamily: fonts.mono, fontSize: 13, lineHeight: 19 },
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
      style={[looks[kind], { color }, style]}
    />
  );
}
