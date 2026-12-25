import { type ReactNode, useEffect, useRef } from 'react';
import { Animated, Easing, type StyleProp, type ViewStyle } from 'react-native';
import { useNativeDriver } from './driver';
import { useReducedMotion } from './use-reduced-motion';

interface Props {
  children: ReactNode;
  /** Position among its neighbors: each one starts a little later. */
  index?: number;
  style?: StyleProp<ViewStyle>;
}

/** Lets its content come in from below when it first appears. */
export function Rise({ children, index = 0, style }: Props) {
  const reduced = useReducedMotion();
  const shown = useRef(new Animated.Value(0)).current;
  const delay = Math.min(index, 8) * 60;
  useEffect(() => {
    if (reduced) {
      shown.setValue(1);
      return;
    }
    const rise = Animated.timing(shown, {
      toValue: 1,
      duration: 420,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver,
    });
    rise.start();
    return () => rise.stop();
  }, [shown, delay, reduced]);
  const translateY = shown.interpolate({
    inputRange: [0, 1],
    outputRange: [16, 0],
  });
  return (
    <Animated.View
      style={[style, { opacity: shown, transform: [{ translateY }] }]}
    >
      {children}
    </Animated.View>
  );
}
