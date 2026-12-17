import type { Download } from '@streammyreels/shared';
import { StyleSheet, View } from 'react-native';
import { Pill } from '../ui';
import { videoMarks } from './video-marks';

/** Tells old versions and videos that only exist here from the others. */
export function VideoMarks({ item }: { item: Download }) {
  const marks = videoMarks(item);
  if (marks.length === 0) return null;
  return (
    <View style={styles.marks}>
      {marks.map((text) => (
        <Pill key={text} text={text} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  marks: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
