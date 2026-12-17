import { StyleSheet, View } from 'react-native';
import { Button, Label } from '../ui';
import { describeMinutes } from './describe-minutes';

const CHOICES = [15, 30, 60, 180, 360, 720, 1440, 10080];

interface Props {
  minutes: number;
  onChange: (minutes: number) => void;
}

/** How often to look for new videos in what the user follows. */
export function CheckEvery({ minutes, onChange }: Props) {
  // The server may have been set to a time that is not among the choices.
  const choices = [...new Set([...CHOICES, minutes])].sort((a, b) => a - b);
  return (
    <View style={styles.setting}>
      <Label>Look for new videos every</Label>
      <View style={styles.choices}>
        {choices.map((choice) => (
          <Button
            key={choice}
            kind="outline"
            label={describeMinutes(choice)}
            pressed={choice === minutes}
            onPress={() => onChange(choice)}
          />
        ))}
      </View>
      <Label tone="muted">
        For all channels and playlists that you follow. Check now in the
        Following tab looks right away.
      </Label>
    </View>
  );
}

const styles = StyleSheet.create({
  setting: { gap: 12 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
