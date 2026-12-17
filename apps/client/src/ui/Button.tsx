import { useState } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';
import { useSpring } from '../motion';
import { fonts, useTheme } from '../theme';
import { Icon } from './Icon';
import type { iconPaths } from './icon-paths';

interface Props {
  label: string;
  onPress: () => void;
  /** Shows only the icon. The label is still read aloud. */
  icon?: keyof typeof iconPaths;
  /** Read aloud in place of the label. */
  describe?: string;
  kind?: 'primary' | 'outline' | 'plain' | 'danger';
  /** For a button that stays pressed, as in a choice. */
  pressed?: boolean;
  disabled?: boolean;
}

export function Button(props: Props) {
  const { label, onPress, icon, describe, kind = 'plain' } = props;
  const { pressed: on, disabled } = props;
  const { colors } = useTheme();
  const [hovered, setHovered] = useState(false);
  const [held, setHeld] = useState(false);
  const scale = useSpring(held ? 0.93 : 1);
  const color = {
    primary: colors.onFill,
    outline: colors.text,
    plain: colors.text,
    danger: colors.danger,
  }[kind];
  const background =
    kind === 'primary'
      ? colors.fill
      : hovered || on
        ? colors.raised
        : kind === 'outline'
          ? colors.surface
          : 'transparent';
  const borderColor = on
    ? colors.blue
    : kind === 'outline'
      ? colors.border
      : 'transparent';
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        role="button"
        aria-label={describe ?? label}
        {...(on !== undefined && { 'aria-pressed': on })}
        disabled={disabled}
        onPress={onPress}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        onPressIn={() => setHeld(true)}
        onPressOut={() => setHeld(false)}
        style={[
          styles.button,
          icon ? styles.icon : styles.text,
          { backgroundColor: background, borderColor },
          disabled && styles.dim,
        ]}
      >
        {icon ? (
          <Icon name={icon} color={color} />
        ) : (
          <Text style={[styles.label, { color }]}>{label}</Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
  },
  icon: { width: 44 },
  text: { paddingHorizontal: 17 },
  label: { fontSize: 15, fontFamily: fonts.medium },
  dim: { opacity: 0.6 },
});
