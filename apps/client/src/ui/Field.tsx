import { type ReactNode, useState } from 'react';
import { StyleSheet, TextInput, type TextInputProps, View } from 'react-native';
import { fonts, useTheme } from '../theme';

interface Props extends TextInputProps {
  label: string;
  invalid?: boolean;
  /** Buttons beside the text. */
  children?: ReactNode;
}

export function Field({ label, invalid, children, ...rest }: Props) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = invalid
    ? colors.danger
    : focused
      ? colors.blue
      : colors.fieldBorder;
  return (
    <View
      style={[styles.field, { backgroundColor: colors.surface, borderColor }]}
    >
      <TextInput
        aria-label={label}
        placeholderTextColor={colors.muted}
        {...rest}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.input, { color: colors.text }]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 18,
    padding: 5,
    gap: 4,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    paddingHorizontal: 13,
    fontSize: 16,
    fontFamily: fonts.text,
    borderRadius: 12,
    // The border around the field shows the focus.
    outlineWidth: 0,
  },
});
