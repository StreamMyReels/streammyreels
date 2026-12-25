import { simpleText } from '@streammyreels/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import { Button, Field } from '../ui';
import { ChoiceRow } from './ChoiceRow';
import type { Choice } from './choice';
import { RowList } from './RowList';

/** A longer list gets a search field. */
const MANY = 10;
const ROW_HEIGHT = 44;

interface Props {
  videos: Choice[];
  /** What happens to the chosen videos, as in "Download". */
  action: string;
  busy: boolean;
  onChoose: (keys: string[]) => void;
}

/** Picks some of many videos. */
export function ChooseVideos({ videos, action, busy, onChoose }: Props) {
  const { colors } = useTheme();
  // A single video needs no choosing.
  const [chosen, setChosen] = useState<ReadonlySet<string>>(
    new Set(videos.length === 1 ? videos.map((v) => v.key) : []),
  );
  const [search, setSearch] = useState('');
  const words = simpleText(search);
  const shown = videos.filter((v) => simpleText(v.title ?? '').includes(words));
  const allOn = shown.length > 0 && shown.every((v) => chosen.has(v.key));
  const toggleShown = () => {
    const next = new Set(chosen);
    for (const { key } of shown) allOn ? next.delete(key) : next.add(key);
    setChosen(next);
  };
  const toggle = (key: string) => {
    const next = new Set(chosen);
    if (!next.delete(key)) next.add(key);
    setChosen(next);
  };
  return (
    <View style={styles.choose}>
      {videos.length > 1 ? (
        <View style={styles.tools}>
          {videos.length > MANY ? (
            <View style={styles.search}>
              <Field
                label="Find in this list"
                placeholder="Find in this list"
                value={search}
                onChangeText={setSearch}
                autoCorrect={false}
              />
            </View>
          ) : null}
          <Button
            kind="outline"
            label={
              allOn
                ? 'Clear'
                : `Select ${words ? `these ${shown.length}` : `all ${videos.length}`}`
            }
            disabled={shown.length === 0}
            onPress={toggleShown}
          />
        </View>
      ) : null}
      <RowList
        items={shown}
        rowHeight={ROW_HEIGHT}
        style={[styles.list, { borderColor: colors.border }]}
        renderRow={(item) => (
          <ChoiceRow
            key={item.key}
            video={item}
            on={chosen.has(item.key)}
            height={ROW_HEIGHT}
            onPress={() => toggle(item.key)}
          />
        )}
      />
      <View style={styles.actions}>
        <Button
          kind="primary"
          label={
            chosen.size > 0
              ? `${action} ${chosen.size}`
              : `Select videos to ${action.toLowerCase()}`
          }
          disabled={busy || chosen.size === 0}
          onPress={() =>
            onChoose(videos.map((v) => v.key).filter((key) => chosen.has(key)))
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  choose: { gap: 12 },
  list: { maxHeight: 340, borderWidth: 1, borderRadius: 12 },
  tools: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  search: { flexGrow: 1, flexBasis: 220 },
  actions: { flexDirection: 'row' },
});
