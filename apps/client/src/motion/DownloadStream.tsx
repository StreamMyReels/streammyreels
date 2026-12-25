import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';
import { fonts, useTheme } from '../theme';
import { Dash } from './Dash';
import { HEIGHT, lanes, WIDTH } from './stream-lanes';
import { useEasedNumber } from './use-eased-number';
import { useReducedMotion } from './use-reduced-motion';

const RADIUS = 34;
const AROUND = 2 * Math.PI * RADIUS;

const dashes = lanes.flatMap((lane, i) => [
  { lane, durationMs: 2200 + ((i * 7) % 5) * 280, ahead: (i * 0.37) % 1 },
  { lane, durationMs: 2900 + ((i * 3) % 4) * 300, ahead: (i * 0.23 + 0.5) % 1 },
]);

/**
 * Pieces of a video travel to the library, where a ring closes as the
 * download gets to 100 percent. Without progress it waits, and stands still.
 */
export function DownloadStream({ progress }: { progress?: number }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [scale, setScale] = useState(0);
  const percent = useEasedNumber(progress ?? 0);
  const running = progress !== undefined;
  return (
    <View
      role="progressbar"
      aria-label="Download"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progress ?? 0}
      style={styles.frame}
      onLayout={(e) => setScale(e.nativeEvent.layout.width / WIDTH)}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        style={StyleSheet.absoluteFill}
        aria-hidden
      >
        {lanes.map(({ path }) => (
          <Path key={path} d={path} stroke={colors.lane} fill="none" />
        ))}
        <Circle
          cx={56}
          cy={90}
          r={19}
          fill={colors.surface}
          stroke={running ? colors.blue : colors.lane}
          strokeWidth={1.5}
        />
        <Circle
          cx={56}
          cy={90}
          r={6.5}
          fill={running ? colors.blue : colors.lane}
        />
        <Circle
          cx={250}
          cy={90}
          r={RADIUS}
          fill={colors.surface}
          stroke={colors.lane}
          strokeWidth={4}
        />
        {percent > 0 ? (
          <Circle
            cx={250}
            cy={90}
            r={RADIUS}
            fill="none"
            stroke={colors.accent}
            strokeWidth={4}
            strokeLinecap="round"
            strokeDasharray={[(AROUND * percent) / 100, AROUND]}
            transform="rotate(-90 250 90)"
          />
        ) : null}
        <SvgText
          x={250}
          y={running ? 96.5 : 94.5}
          textAnchor="middle"
          fontFamily={fonts.heading}
          fontSize={running ? 18 : 13}
          fill={running ? colors.text : colors.muted}
        >
          {running ? `${Math.round(percent)}%` : 'Waiting'}
        </SvgText>
      </Svg>
      {running && !reduced && scale > 0
        ? dashes.map((dash) => (
            <Dash
              key={`${dash.lane.path}${dash.durationMs}`}
              {...dash}
              scale={scale}
            />
          ))
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', height: '100%' },
});
