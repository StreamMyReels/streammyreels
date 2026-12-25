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
  /** Makes the whole card a button. Parts that let clicks through need `pointerEvents`. */
  onPress?: () => void;
  /** What the button does, for screen readers. */
  describe?: string;
  style?: StyleProp<ViewStyle>;
}

/** A surface that comes in from below, and lifts under the mouse. */
export function Card(props: Props) {
  const { children, index = 0, active, onPress, describe, style } = props;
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
          {onPress ? (
            // Behind the content, so that menus of the card are not inside it.
            <Pressable
              role="button"
              aria-label={describe}
              onPress={onPress}
              onHoverIn={() => setHovered(true)}
              onHoverOut={() => setHovered(false)}
              style={[StyleSheet.absoluteFill, styles.button]}
            />
          ) : null}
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
  // Inside the edge, which would cut off the mark of the focus.
  button: { cursor: 'pointer', borderRadius: 15, outlineOffset: -3 },
});
