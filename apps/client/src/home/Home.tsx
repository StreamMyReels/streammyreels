import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Following } from '../following';
import { Library } from '../library';
import { Lists } from '../lists';
import { Glow } from '../motion';
import { Search } from '../search';
import { SourcePage } from '../sources';
import { useLibraryData } from '../state';
import { useTheme } from '../theme';
import { AlertText, usePage } from '../ui';
import { Header } from './Header';
import { Tabs } from './Tabs';
import type { Tab } from './tab';

/** The whole app: tabs that share what the server has. */
export function Home() {
  const { scheme, colors } = useTheme();
  const { narrow, padding } = usePage();
  const data = useLibraryData();
  const [tab, setTab] = useState<Tab>('videos');
  const [sourceId, setSourceId] = useState<string>();
  // Gone once it is deleted.
  const source = data.subscriptions?.find(({ id }) => id === sourceId);

  const open = (next: Tab) => {
    setSourceId(undefined);
    setTab(next);
  };
  const news = (data.subscriptions ?? []).reduce((n, s) => n + s.unwatched, 0);
  const tabs = <Tabs tab={tab} onChange={open} news={news} />;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Glow />
      <Header>{narrow ? null : <View style={styles.tabs}>{tabs}</View>}</Header>
      {data.offline ? (
        <View style={{ paddingHorizontal: padding, paddingTop: 12 }}>
          <AlertText text="Cannot reach the server. Trying again…" />
        </View>
      ) : null}
      <View style={styles.page}>
        {tab === 'videos' ? (
          <Library data={data} onSourceAdded={() => open('following')} />
        ) : null}
        {tab === 'following' && source ? (
          <SourcePage
            key={source.id}
            source={source}
            data={data}
            onBack={() => setSourceId(undefined)}
          />
        ) : null}
        {tab === 'following' && !source ? (
          <Following data={data} onOpen={({ id }) => setSourceId(id)} />
        ) : null}
        {tab === 'lists' ? <Lists data={data} /> : null}
        {tab === 'search' ? <Search data={data} /> : null}
      </View>
      {narrow ? (
        <View
          style={[
            styles.bottom,
            { borderColor: colors.border, backgroundColor: colors.background },
          ]}
        >
          {tabs}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, width: '100%', overflow: 'hidden' },
  tabs: { width: 440 },
  page: { flex: 1 },
  bottom: {
    borderTopWidth: 1,
    paddingTop: 8,
    paddingHorizontal: 16,
    // Room for the phone's home bar.
    paddingBottom: Platform.OS === 'web' ? 8 : 28,
  },
});
