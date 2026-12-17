import type { Subscription } from '@streammyreels/shared';
import { ScrollView, StyleSheet, View } from 'react-native';
import { checkSubscriptions } from '../api';
import { Spin } from '../motion';
import type { LibraryData } from '../state';
import { useTheme } from '../theme';
import {
  AlertText,
  Button,
  Empty,
  Icon,
  Label,
  useAction,
  usePage,
} from '../ui';
import { FollowForm } from './FollowForm';
import { SubscriptionCard } from './SubscriptionCard';

interface Props {
  data: LibraryData;
  onShow: (subscription: Subscription) => void;
}

/** The channels and playlists that the user follows. */
export function Following({ data, onShow }: Props) {
  const { colors } = useTheme();
  const { padding, gap, cardWidth } = usePage();
  const { error, run } = useAction();
  const { subscriptions, downloads = [], refresh } = data;
  if (!subscriptions) return null;

  const checking = subscriptions.some((s) => !s.checkedAt);
  const times = subscriptions.flatMap((s) => s.checkedAt ?? []).sort();
  const last = times.at(-1);
  const groups = [
    {
      name: 'Channels',
      items: subscriptions.filter((s) => s.kind === 'channel'),
    },
    {
      name: 'Playlists',
      items: subscriptions.filter((s) => s.kind === 'playlist'),
    },
  ].filter(({ items }) => items.length > 0);

  return (
    <ScrollView contentContainerStyle={[styles.page, { padding }]}>
      <View style={styles.top}>
        <View style={styles.title}>
          <Label kind="title">Following</Label>
          {subscriptions.length > 0 ? (
            <Label kind="note" aria-live="polite">
              {checking || !last
                ? 'Looking for new videos…'
                : `Checked at ${new Date(last).toLocaleTimeString(undefined, { timeStyle: 'short' })}`}
            </Label>
          ) : null}
        </View>
        {subscriptions.length > 0 ? (
          <View style={styles.check}>
            <Spin on={checking}>
              <Icon name="refresh" color={colors.muted} size={20} />
            </Spin>
            <Button
              kind="outline"
              label="Check now"
              disabled={checking}
              onPress={() =>
                run(async () => {
                  await checkSubscriptions();
                  await refresh();
                })
              }
            />
          </View>
        ) : null}
      </View>
      <FollowForm onFollowed={refresh} />
      <AlertText text={error} />
      {groups.length === 0 ? (
        <Empty
          title="You follow nothing yet"
          hint="Paste a link to a channel or playlist above. New videos then arrive by themselves."
        />
      ) : null}
      {groups.map(({ name, items }) => (
        <View key={name} style={styles.group}>
          <Label kind="section">{name}</Label>
          <View style={[styles.cards, { gap }]}>
            {items.map((item, index) => (
              <View key={item.id} style={{ width: cardWidth }}>
                <SubscriptionCard
                  item={item}
                  index={index}
                  cover={downloads.find(
                    (d) => d.subscriptionId === item.id && d.status === 'done',
                  )}
                  onShow={() => onShow(item)}
                  onChanged={refresh}
                />
              </View>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { gap: 24 },
  top: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  title: { gap: 4 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  group: { gap: 14 },
  cards: { flexDirection: 'row', flexWrap: 'wrap' },
});
