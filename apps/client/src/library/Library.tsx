import type { Download } from '@streammyreels/shared';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import { removeDownload } from '../api';
import { useTheme } from '../theme';
import { AddForm } from './AddForm';
import { AlertText } from './AlertText';
import { EmptyLibrary } from './EmptyLibrary';
import { Header } from './Header';
import { GAP, MAX_WIDTH } from './layout';
import { Player } from './Player';
import { useDownloads } from './use-downloads';
import { VideoCard } from './VideoCard';

const MIN_CARD_WIDTH = 270;

/** The whole screen: add a link, play a video, and see all downloads. */
export function Library() {
  const { scheme, colors } = useTheme();
  const { width } = useWindowDimensions();
  const list = useRef<FlatList<Download>>(null);
  const { downloads, offline, refresh } = useDownloads();
  const [playing, setPlaying] = useState<Download>();
  const [error, setError] = useState('');

  const play = (item: Download) => {
    setPlaying(item);
    list.current?.scrollToOffset({ offset: 0, animated: true });
  };

  const remove = async (item: Download) => {
    try {
      await removeDownload(item.id);
      if (playing?.id === item.id) setPlaying(undefined);
      setError('');
      await refresh();
    } catch (cause) {
      setError(`Could not remove the video: ${(cause as Error).message}`);
    }
  };

  const content = Math.min(width, MAX_WIDTH) - 2 * GAP;
  const columns = Math.max(
    1,
    Math.floor((content + GAP) / (MIN_CARD_WIDTH + GAP)),
  );
  const cardWidth = (content - GAP * (columns - 1)) / columns;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Header />
      <FlatList
        // The number of columns cannot change while a list is shown.
        key={columns}
        ref={list}
        data={downloads ?? []}
        numColumns={columns}
        keyExtractor={(item) => item.id}
        style={styles.list}
        contentContainerStyle={styles.content}
        {...(columns > 1 && { columnWrapperStyle: styles.columns })}
        ListHeaderComponent={
          <View style={styles.intro}>
            <AddForm onAdded={refresh} />
            <AlertText
              text={offline ? 'Cannot reach the server. Trying again…' : ''}
            />
            <AlertText text={error} />
            {playing ? (
              <Player
                key={playing.id}
                item={playing}
                onClose={() => setPlaying(undefined)}
              />
            ) : null}
          </View>
        }
        ListEmptyComponent={downloads ? <EmptyLibrary /> : undefined}
        renderItem={({ item }) => (
          <View style={{ width: cardWidth }}>
            <VideoCard
              item={item}
              playing={item.id === playing?.id}
              onPlay={() => play(item)}
              onRemove={() => remove(item)}
            />
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, width: '100%' },
  list: { flex: 1, width: '100%' },
  content: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    padding: GAP,
    gap: GAP,
  },
  columns: { gap: GAP },
  intro: { gap: GAP, paddingTop: 8 },
});
