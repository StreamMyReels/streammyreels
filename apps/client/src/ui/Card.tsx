import { type ReactNode, useState } from 'react';
import {
  Animated,
  Pressable,
  type StyleProp,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import { Rise, useSpring } from '../motion';
import { useTheme } from '../theme';

interface Props {
  children: ReactNode;
  /** Position among its neighbors, for when it appears. */
  index?: number;
  /** Marks the one in use. */
  active?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** A surface that comes in from below, and lifts under the mouse. */
export function Card({ children, index = 0, active, style }: Props) {
  const { colors } = useTheme();
  const [hovered, setHovered] = useState(false);
  const translateY = useSpring(hovered ? -4 : 0);
  return (
    <Rise index={index} style={styles.fill}>
      <Animated.View style={[styles.fill, { transform: [{ translateY }] }]}>
        <Pressable
          // Only for the mouse: the buttons inside do the work.
          accessible={false}
          tabIndex={-1}
          onHoverIn={() => setHovered(true)}
          onHoverOut={() => setHovered(false)}
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: active
                ? colors.accent
                : hovered
                  ? colors.blue
                  : colors.border,
            },
            style,
          ]}
        >
          {children}
        </Pressable>
      </Animated.View>
    </Rise>
  );
}

const styles = StyleSheet.create({
  fill: { flexGrow: 1 },
  card: {
    flexGrow: 1,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    cursor: 'auto',
  },
});
