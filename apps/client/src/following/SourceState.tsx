import type { Subscription } from '@streammyreels/shared';
import { StyleSheet, View } from 'react-native';
import { Label, Pill } from '../ui';

/** How far the downloads are, and what is paused. */
export function SourceState({ item }: { item: Subscription }) {
  const { downloaded, videos, ignored, followed, paused, checkedAt } = item;
  const looking = followed && !checkedAt && videos === 0;
  const left = ignored > 0 ? `, ${ignored} ignored` : '';
  return (
    <View style={styles.state}>
      <Label kind="note">
        {looking
          ? 'Looking for videos…'
          : `${downloaded} of ${videos} downloaded${left}`}
      </Label>
      {paused ? <Pill text="Downloads paused" /> : null}
      {followed ? null : <Pill text="Updates paused" />}
    </View>
  );
}

const styles = StyleSheet.create({
  state: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
});
