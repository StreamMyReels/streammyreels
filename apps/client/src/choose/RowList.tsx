import { type ReactNode, useState } from 'react';
import {
  ScrollView,
  type StyleProp,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';

/** Rows drawn above and below those in sight. */
const EXTRA = 10;

interface Props<T> {
  items: T[];
  rowHeight: number;
  renderRow: (item: T) => ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * A long list with a scrollbar of its own, inside a page that scrolls. A
 * FlatList cannot do that: inside another one, it does not scroll on the web.
 */
export function RowList<T>(props: Props<T>) {
  const { items, rowHeight, renderRow, style } = props;
  const { height } = useWindowDimensions();
  const [top, setTop] = useState(0);
  const rows = Math.ceil(height / rowHeight) + 2 * EXTRA;
  const last = Math.max(0, items.length - rows);
  const first = Math.min(last, Math.max(0, top - EXTRA));
  const shown = items.slice(first, first + rows);
  const below = items.length - first - shown.length;
  return (
    <ScrollView
      style={style}
      nestedScrollEnabled
      scrollEventThrottle={32}
      onScroll={({ nativeEvent }) =>
        setTop(Math.floor(nativeEvent.contentOffset.y / rowHeight))
      }
    >
      <View style={{ height: first * rowHeight }} />
      {shown.map(renderRow)}
      <View style={{ height: below * rowHeight }} />
    </ScrollView>
  );
}
