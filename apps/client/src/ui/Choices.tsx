import { StyleSheet, View } from 'react-native';
import { Button } from './Button';
import { Label } from './Label';

interface Props<T> {
  label: string;
  value: T;
  options: { value: T; name: string }[];
  /** What the choice does. */
  hint?: string;
  onChange: (value: T) => void;
}

/** A setting with a few possible values. */
export function Choices<T extends string | number | boolean>(props: Props<T>) {
  const { label, value, options, hint, onChange } = props;
  return (
    <View role="group" aria-label={label} style={styles.setting}>
      <Label>{label}</Label>
      <View style={styles.choices}>
        {options.map((option) => (
          <Button
            key={String(option.value)}
            kind="outline"
            label={option.name}
            describe={`${label}: ${option.name}`}
            pressed={option.value === value}
            onPress={() => onChange(option.value)}
          />
        ))}
      </View>
      {hint ? <Label tone="muted">{hint}</Label> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  setting: { gap: 10 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
