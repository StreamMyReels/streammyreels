import { StyleSheet, View } from 'react-native';
import { AlertText } from './AlertText';
import { Button } from './Button';
import { Label } from './Label';
import { Sheet } from './Sheet';

interface Props {
  title: string;
  /** What happens, and what does not. */
  text: string;
  /** What the button says that goes ahead. */
  action: string;
  busy?: boolean;
  error?: string;
  onConfirm: () => void;
  onClose: () => void;
}

/** Asks before something is gone. */
export function ConfirmSheet(props: Props) {
  const { title, text, action, busy = false, error = '' } = props;
  const { onConfirm, onClose } = props;
  return (
    <Sheet title={title} onClose={onClose}>
      <Label>{text}</Label>
      <View style={styles.actions}>
        <Button kind="outline" label="Keep" onPress={onClose} />
        <Button
          kind="danger"
          label={action}
          disabled={busy}
          onPress={onConfirm}
        />
      </View>
      <AlertText text={error} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
});
