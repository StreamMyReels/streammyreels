import { createDownloadSchema } from '@streammyreels/shared';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { addDownload } from '../api';
import { useTheme } from '../theme';
import { Button } from '../ui';
import { AlertText } from './AlertText';

export function AddForm({ onAdded }: { onAdded: () => Promise<void> }) {
  const { colors } = useTheme();
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const add = async () => {
    const body = createDownloadSchema.safeParse({ url: url.trim() });
    if (!body.success) {
      setError('Enter a link that starts with http:// or https://');
      return;
    }
    setBusy(true);
    try {
      await addDownload(body.data);
      setUrl('');
      setError('');
      await onAdded();
    } catch (cause) {
      setError(`Could not add the link: ${(cause as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.form}>
      <View
        style={[
          styles.field,
          {
            backgroundColor: colors.field,
            borderColor: error ? colors.danger : colors.fieldBorder,
          },
        ]}
      >
        <TextInput
          style={[styles.input, { color: colors.text }]}
          value={url}
          onChangeText={setUrl}
          onSubmitEditing={add}
          placeholder="Paste a video link"
          placeholderTextColor={colors.muted}
          aria-label="Video link"
          autoCapitalize="none"
          autoCorrect={false}
          inputMode="url"
        />
        <Button kind="primary" label="Download" onPress={add} disabled={busy} />
      </View>
      <AlertText text={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 8 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    padding: 5,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    paddingHorizontal: 12,
    fontSize: 16,
    borderRadius: 10,
  },
});
