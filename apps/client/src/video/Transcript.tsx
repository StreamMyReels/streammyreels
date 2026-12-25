import type { TranscriptLine } from '@streammyreels/shared';
import { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
} from 'react-native';
import { getTranscript } from '../api';
import { useTheme } from '../theme';
import { Label } from '../ui';
import { formatDuration } from './format';
import { joinLines } from './join-lines';

/** Room for a passage or so before the current one. */
const ABOVE = 60;

interface Props {
  id: string;
  /** Where the video is, in seconds. */
  seconds: number;
  onSeek: (seconds: number) => void;
}

/** What is said. Select a passage to go there. */
export function Transcript({ id, seconds, onSeek }: Props) {
  const { colors } = useTheme();
  const list = useRef<ScrollViewInstance>(null);
  /** How far down each passage is. */
  const tops = useRef<number[]>([]);
  const [lines, setLines] = useState<TranscriptLine[] | null>();
  useEffect(() => {
    getTranscript(id)
      .then((all) => setLines(joinLines(all)))
      .catch(() => setLines(null));
  }, [id]);
  const current =
    lines?.findLastIndex((line) => line.start < seconds + 1) ?? -1;
  const show = (index: number, animated: boolean) => {
    const top = tops.current[index];
    if (top === undefined) return;
    list.current?.scrollTo({ y: Math.max(0, top - ABOVE), animated });
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: only for a new passage.
  useEffect(() => show(current, true), [current]);

  if (!lines) {
    return (
      <Label tone="muted" style={styles.empty}>
        {lines === null ? 'This video has no transcript.' : 'Loading…'}
      </Label>
    );
  }
  return (
    <ScrollView
      ref={list}
      nestedScrollEnabled
      style={[styles.list, { borderColor: colors.border }]}
    >
      {lines.map((line, index) => (
        <Pressable
          key={line.start}
          role="button"
          aria-current={index === current}
          onLayout={({ nativeEvent }) => {
            tops.current[index] = nativeEvent.layout.y;
            // Its place was not known when it became the current one.
            if (index === current) show(index, false);
          }}
          onPress={() => onSeek(line.start)}
          style={[
            styles.line,
            index === current && { backgroundColor: colors.raised },
          ]}
        >
          <Label kind="note" style={styles.time}>
            {formatDuration(line.start)}
          </Label>
          <Label style={styles.text}>{line.text}</Label>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  empty: { padding: 16 },
  list: { height: 240, borderTopWidth: 1 },
  line: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 7,
    paddingHorizontal: 16,
  },
  time: { minWidth: 58, lineHeight: 23 },
  text: { flex: 1 },
});
