import type { VideoList } from '@streammyreels/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { addList, updateList } from '../api';
import { Rise } from '../motion';
import { AlertText, Button, Field, useAction } from '../ui';

interface Props {
  videoId: string;
  lists: VideoList[];
  onChanged: () => Promise<void>;
}

/** Puts a video into lists, or takes it out. */
export function ListPicker({ videoId, lists, onChanged }: Props) {
  const [name, setName] = useState('');
  const { busy, error, run } = useAction();
  const toggle = ({ id, downloadIds }: VideoList) =>
    run(async () => {
      const rest = downloadIds.filter((other) => other !== videoId);
      const added = rest.length === downloadIds.length;
      await updateList(id, { downloadIds: added ? [...rest, videoId] : rest });
      await onChanged();
    });
  const create = () =>
    run(async () => {
      const list = await addList({ name });
      await updateList(list.id, { downloadIds: [videoId] });
      setName('');
      await onChanged();
    });
  return (
    <Rise style={styles.picker}>
      <View style={styles.lists}>
        {lists.map((list) => (
          <Button
            key={list.id}
            kind="outline"
            label={list.name}
            pressed={list.downloadIds.includes(videoId)}
            disabled={busy}
            onPress={() => toggle(list)}
          />
        ))}
      </View>
      <Field
        label="Name of a new list"
        placeholder="New list"
        value={name}
        onChangeText={setName}
        onSubmitEditing={create}
        maxLength={100}
      >
        <Button
          label="Add"
          describe="Add to a new list"
          disabled={busy || !name.trim()}
          onPress={create}
        />
      </Field>
      <AlertText text={error} />
    </Rise>
  );
}

const styles = StyleSheet.create({
  picker: { gap: 10, paddingHorizontal: 12, paddingBottom: 12 },
  lists: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
