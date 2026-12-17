import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../theme';
import { useNativeDriver } from './driver';
import { useReducedMotion } from './use-reduced-motion';

/** A soft light that slowly wanders behind the page. */
export function Glow() {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const drift = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) return;
    const to = (toValue: number) =>
      Animated.timing(drift, {
        toValue,
        duration: 16000,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver,
      });
    const loop = Animated.loop(Animated.sequence([to(1), to(0)]));
    loop.start();
    return () => loop.stop();
  }, [drift, reduced]);
  const move = (distance: number) =>
    drift.interpolate({ inputRange: [0, 1], outputRange: [0, distance] });
  return (
    <Animated.View
      style={[
        styles.glow,
        { transform: [{ translateX: move(-140) }, { translateY: move(120) }] },
      ]}
    >
      <Svg width="100%" height="100%" aria-hidden>
        <Defs>
          <RadialGradient id="glow">
            <Stop offset="0" stopColor={colors.blue} stopOpacity={0.18} />
            <Stop offset="1" stopColor={colors.blue} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#glow)" />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  glow: {
    position: 'absolute',
    top: -120,
    right: -160,
    width: 900,
    height: 640,
    pointerEvents: 'none',
  },
});
