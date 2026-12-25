import type { View as ViewName } from '@streammyreels/shared';
import { StyleSheet, View } from 'react-native';
import { Button } from '../ui';

interface Props {
  view: ViewName;
  onChange: (view: ViewName) => void;
}

/** Switches between cards and a list. */
export function ViewSwitch({ view, onChange }: Props) {
  return (
    <View role="group" aria-label="View" style={styles.switch}>
      <Button
        icon="cards"
        label="Show as cards"
        pressed={view === 'cards'}
        onPress={() => onChange('cards')}
      />
      <Button
        icon="list"
        label="Show as a list"
        pressed={view === 'list'}
        onPress={() => onChange('list')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  switch: { flexDirection: 'row', gap: 4 },
});
