import type { TranscriptLine } from '@streammyreels/shared';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet } from 'react-native';
import { getTranscript } from '../api';
import { useTheme } from '../theme';
import { Label } from '../ui';
import { formatDuration } from './format';

interface Props {
  id: string;
  /** Where the video is, in seconds. */
  seconds: number;
  onSeek: (seconds: number) => void;
}

/** What is said, line by line. Select a line to go there. */
export function Transcript({ id, seconds, onSeek }: Props) {
  const { colors } = useTheme();
  const list = useRef<FlatList<TranscriptLine>>(null);
  const [lines, setLines] = useState<TranscriptLine[] | null>();
  useEffect(() => {
    getTranscript(id)
      .then(setLines)
      .catch(() => setLines(null));
  }, [id]);
  const current =
    lines?.findLastIndex((line) => line.start < seconds + 1) ?? -1;
  useEffect(() => {
    if (current < 0) return;
    list.current?.scrollToIndex({
      index: current,
      viewPosition: 0.4,
      animated: true,
    });
  }, [current]);

  if (!lines) {
    return (
      <Label tone="muted" style={styles.empty}>
        {lines === null ? 'This video has no transcript.' : 'Loading…'}
      </Label>
    );
  }
  return (
    <FlatList
      ref={list}
      data={lines}
      extraData={current}
      keyExtractor={(_, index) => String(index)}
      nestedScrollEnabled
      style={[styles.list, { borderColor: colors.border }]}
      // Lines that are not drawn yet have no known place: get closer first.
      onScrollToIndexFailed={({ index, averageItemLength }) =>
        list.current?.scrollToOffset({ offset: index * averageItemLength })
      }
      renderItem={({ item, index }) => (
        <Pressable
          role="button"
          aria-current={index === current}
          onPress={() => onSeek(item.start)}
          style={[
            styles.line,
            index === current && { backgroundColor: colors.raised },
          ]}
        >
          <Label kind="note" style={styles.time}>
            {formatDuration(item.start)}
          </Label>
          <Label style={styles.text}>{item.text}</Label>
        </Pressable>
      )}
    />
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
