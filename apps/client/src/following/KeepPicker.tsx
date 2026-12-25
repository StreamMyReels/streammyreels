import { StyleSheet, View } from 'react-native';
import { Button, Label } from '../ui';

const choices = [5, 10, 20, 50, null];

interface Props {
  keep: number | null;
  onChange: (keep: number | null) => void;
}

/** How many videos of a channel or playlist stay in the library. */
export function KeepPicker({ keep, onChange }: Props) {
  return (
    <View style={styles.picker}>
      <Label tone="muted">Keep the newest</Label>
      <View style={styles.choices}>
        {choices.map((choice) => (
          <Button
            key={choice}
            label={choice === null ? 'All' : String(choice)}
            pressed={choice === keep}
            onPress={() => onChange(choice)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  picker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 2 },
});
