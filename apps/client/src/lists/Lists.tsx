import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { addList } from '../api';
import type { LibraryData } from '../state';
import { useTheme } from '../theme';
import {
  AlertText,
  Button,
  Empty,
  Label,
  Sheet,
  useAction,
  usePage,
} from '../ui';
import { ListView } from './ListView';
import { NameForm } from './NameForm';

/** The lists that the user makes of their videos. */
export function Lists({ data }: { data: LibraryData }) {
  const { colors } = useTheme();
  const { padding, narrow } = usePage();
  const [selected, setSelected] = useState<string>();
  const [naming, setNaming] = useState(false);
  const { busy, error, run } = useAction();
  const { lists, downloads = [], refresh } = data;
  if (!lists) return null;
  const list = lists.find(({ id }) => id === selected) ?? lists[0];

  const create = (name: string) =>
    run(async () => {
      const { id } = await addList({ name });
      await refresh();
      setSelected(id);
      setNaming(false);
    });

  return (
    <ScrollView contentContainerStyle={[styles.page, { padding }]}>
      <View style={styles.top}>
        <Label kind="title">Your lists</Label>
        <Button
          kind="primary"
          label="New list"
          onPress={() => setNaming(true)}
        />
      </View>
      {naming ? (
        <Sheet title="New list" onClose={() => setNaming(false)}>
          <NameForm action="Create" busy={busy} onSubmit={create} />
          <AlertText text={error} />
        </Sheet>
      ) : null}
      {list ? (
        <View style={narrow ? styles.stacked : styles.beside}>
          <View style={narrow ? styles.chips : styles.names}>
            {lists.map(({ id, name, downloadIds }) => (
              <Pressable
                key={id}
                role="button"
                aria-pressed={id === list.id}
                onPress={() => setSelected(id)}
                style={[
                  styles.choice,
                  { borderColor: id === list.id ? colors.blue : colors.border },
                  id === list.id && { backgroundColor: colors.raised },
                ]}
              >
                <Label numberOfLines={1} style={styles.name}>
                  {name}
                </Label>
                <Label kind="note">{downloadIds.length}</Label>
              </Pressable>
            ))}
          </View>
          <ListView
            key={list.id}
            list={list}
            downloads={downloads}
            onChanged={refresh}
          />
        </View>
      ) : (
        <Empty
          title="No lists yet"
          hint="Make one for a trip, a hobby or tonight, and add videos to it."
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { gap: 20 },
  top: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  beside: { flexDirection: 'row', alignItems: 'flex-start', gap: 28 },
  stacked: { gap: 18 },
  names: { width: 260, gap: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    minHeight: 46,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 12,
  },
  name: { flexShrink: 1 },
});
