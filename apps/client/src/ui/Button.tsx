import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useTheme } from '../theme';
import { Icon } from './Icon';
import type { iconPaths } from './icon-paths';

interface Props {
  label: string;
  onPress: () => void;
  /** Shows only the icon. The label is still read aloud. */
  icon?: keyof typeof iconPaths;
  /** Read aloud in place of the label. */
  describe?: string;
  kind?: 'primary' | 'plain' | 'danger';
  disabled?: boolean;
}

export function Button(props: Props) {
  const { label, onPress, icon, describe, kind = 'plain', disabled } = props;
  const { colors } = useTheme();
  const [hovered, setHovered] = useState(false);
  const color = {
    primary: colors.onAccent,
    plain: colors.text,
    danger: colors.danger,
  }[kind];
  return (
    <Pressable
      role="button"
      aria-label={describe ?? label}
      disabled={disabled}
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [
        styles.button,
        icon ? styles.icon : styles.text,
        kind === 'primary'
          ? { backgroundColor: colors.accent }
          : hovered && { backgroundColor: colors.placeholder },
        (pressed || disabled) && styles.dim,
      ]}
    >
      {icon ? (
        <Icon name={icon} color={color} />
      ) : (
        <Text style={[styles.label, { color }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  icon: { width: 44 },
  text: { paddingHorizontal: 18 },
  label: { fontSize: 15, fontWeight: '600' },
  dim: { opacity: 0.6 },
});
