import type { Download, Subscription } from '@streammyreels/shared';
import { useRef, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { changeSettings, queueDownload, removeDownload } from '../api';
import { SourceActions, SourceState } from '../following';
import { VideoCard, VideoRow } from '../library';
import type { LibraryData } from '../state';
import { AlertText, Button, Empty, Label, useAction, usePage } from '../ui';
import { Player } from '../video';
import { ViewSwitch } from './ViewSwitch';

interface Props {
  source: Subscription;
  data: LibraryData;
  onBack: () => void;
}

/** A channel or playlist with all that is inside, as cards or as a list. */
export function SourcePage({ source, data, onBack }: Props) {
  const { padding, gap, columns: cardColumns, cardWidth } = usePage();
  const list = useRef<FlatList<Download>>(null);
  const [playing, setPlaying] = useState<Download>();
  const { error, run } = useAction();
  const { downloads = [], lists = [], settings, refresh } = data;
  const view = settings?.view ?? 'cards';
  const columns = view === 'cards' ? cardColumns : 1;
  const Video = view === 'cards' ? VideoCard : VideoRow;
  const inside = downloads.filter((d) => d.subscriptionId === source.id);
  const shown = [
    ...inside.filter((d) => d.status !== 'ignored'),
    ...inside.filter((d) => d.status === 'ignored'),
  ];

  const change = (action: () => Promise<unknown>) =>
    run(async () => {
      await action();
      await refresh();
    });
  const play = (item: Download) => {
    setPlaying(item);
    list.current?.scrollToOffset({ offset: 0, animated: true });
  };
  const remove = (item: Download) =>
    change(async () => {
      await removeDownload(item.id);
      if (playing?.id === item.id) setPlaying(undefined);
    });

  return (
    <FlatList
      // The number of columns cannot change while a list is shown.
      key={`${view}${columns}`}
      ref={list}
      data={shown}
      extraData={[lists, playing]}
      numColumns={columns}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding, gap: view === 'cards' ? gap : 8 }}
      {...(columns > 1 && { columnWrapperStyle: { gap } })}
      ListHeaderComponent={
        <View style={styles.intro}>
          <View style={styles.row}>
            <Button
              kind="outline"
              label="All channels and playlists"
              onPress={onBack}
            />
            <ViewSwitch
              view={view}
              onChange={(next) => change(() => changeSettings({ view: next }))}
            />
          </View>
          <View style={styles.row}>
            <View style={styles.title}>
              <Label kind="title">{source.title}</Label>
              <SourceState item={source} />
            </View>
            <SourceActions item={source} onChanged={refresh} />
          </View>
          <AlertText text={error || (source.error ?? '')} />
          {playing ? (
            <Player
              key={playing.id}
              item={playing}
              downloads={downloads}
              onVersion={setPlaying}
              onClose={() => setPlaying(undefined)}
            />
          ) : null}
        </View>
      }
      ListEmptyComponent={
        <Empty
          title="No videos yet"
          hint="They appear here as soon as they are found."
        />
      }
      renderItem={({ item, index }) => (
        <View style={view === 'cards' && { width: cardWidth }}>
          <Video
            item={item}
            index={index}
            lists={lists}
            playing={item.id === playing?.id}
            onPlay={() => play(item)}
            onDownload={() => change(() => queueDownload(item.id))}
            onRemove={() => remove(item)}
            onChanged={refresh}
          />
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  intro: { gap: 18, paddingBottom: 6 },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  title: { flexShrink: 1, gap: 6 },
});
