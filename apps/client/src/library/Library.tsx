import type { Download, Subscription } from '@streammyreels/shared';
import { useRef, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { removeDownload } from '../api';
import type { LibraryData } from '../state';
import { AlertText, Button, Empty, Label, useAction, usePage } from '../ui';
import { Player } from '../video';
import { AddForm } from './AddForm';
import { VideoCard } from './VideoCard';

interface Props {
  data: LibraryData;
  /** Shows only the videos of this channel or playlist. */
  source: Subscription | undefined;
  onClearSource: () => void;
  onFollowed: () => void;
}

/** Add a link, play a video, and see all downloads. */
export function Library({ data, source, onClearSource, onFollowed }: Props) {
  const { padding, gap, columns, cardWidth } = usePage();
  const list = useRef<FlatList<Download>>(null);
  const [playing, setPlaying] = useState<Download>();
  const { error, run } = useAction();
  const { downloads, lists = [], refresh } = data;
  const shown = source
    ? downloads?.filter((d) => d.subscriptionId === source.id)
    : downloads;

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
          <View style={styles.title}>
            <Label kind="title">{source ? source.title : 'Your videos'}</Label>
            {source ? (
              <Button
                kind="outline"
                label="Show all videos"
                onPress={onClearSource}
              />
            ) : null}
          </View>
          {source ? null : (
            <AddForm onAdded={refresh} onFollowed={onFollowed} />
          )}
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
            hint={
              source
                ? 'They appear here as soon as they are found.'
                : 'Paste a link above to download your first one.'
            }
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
  title: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
});
