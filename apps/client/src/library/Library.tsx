import type { Download } from '@streammyreels/shared';
import { useRef, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { removeDownload } from '../api';
import type { LibraryData } from '../state';
import { AlertText, Empty, Label, useAction, usePage } from '../ui';
import { Player } from '../video';
import { AddForm } from './AddForm';
import { VideoCard } from './VideoCard';

interface Props {
  data: LibraryData;
  /** Runs when the link of a channel or playlist was added. */
  onSourceAdded: () => void;
}

/** Add a link, play a video, and see all single videos. */
export function Library({ data, onSourceAdded }: Props) {
  const { padding, gap, columns, cardWidth } = usePage();
  const list = useRef<FlatList<Download>>(null);
  const [playing, setPlaying] = useState<Download>();
  const { error, run } = useAction();
  const { downloads, lists = [], refresh } = data;
  const shown = downloads?.filter((d) => !d.subscriptionId);

  const play = (item: Download) => {
    setPlaying(item);
    list.current?.scrollToOffset({ offset: 0, animated: true });
  };
  const remove = (item: Download) =>
    run(async () => {
      await removeDownload(item.id);
      if (playing?.id === item.id) setPlaying(undefined);
      await refresh();
    });

  return (
    <FlatList
      // The number of columns cannot change while a list is shown.
      key={columns}
      ref={list}
      data={shown ?? []}
      extraData={[lists, playing]}
      numColumns={columns}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding, gap }}
      {...(columns > 1 && { columnWrapperStyle: { gap } })}
      ListHeaderComponent={
        <View style={styles.intro}>
          <Label kind="title">Your videos</Label>
          <AddForm onAdded={refresh} onSourceAdded={onSourceAdded} />
          <AlertText text={error} />
          {playing ? (
            <Player
              key={playing.id}
              item={playing}
              downloads={downloads ?? []}
              onVersion={setPlaying}
              onClose={() => setPlaying(undefined)}
            />
          ) : null}
        </View>
      }
      ListEmptyComponent={
        downloads ? (
          <Empty
            title="No videos yet"
            hint="Paste a link above to download your first one."
          />
        ) : undefined
      }
      renderItem={({ item, index }) => (
        <View style={{ width: cardWidth }}>
          <VideoCard
            item={item}
            index={index}
            lists={lists}
            playing={item.id === playing?.id}
            onPlay={() => play(item)}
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
});
