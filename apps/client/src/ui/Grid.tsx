import type { ReactElement, Ref } from 'react';
import { FlatList, View } from 'react-native';

interface Props<T> {
  ref?: Ref<FlatList<T[]>>;
  items: T[];
  columns: number;
  padding: number;
  gap: number;
  header: ReactElement;
  empty?: ReactElement | undefined;
  renderItem: (item: T, index: number) => ReactElement;
}

/**
 * Items in columns below a header. FlatList has columns too, but starts over
 * when their number changes, which would restart a video in the header.
 */
export function Grid<T extends { id: string }>(props: Props<T>) {
  const { ref, items, columns, padding, gap, header, empty } = props;
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += columns) {
    rows.push(items.slice(i, i + columns));
  }
  return (
    <FlatList
      ref={ref}
      data={rows}
      keyExtractor={(row) => row.map((item) => item.id).join()}
      contentContainerStyle={{ padding, gap }}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      renderItem={({ item: row, index }) => (
        <View style={{ flexDirection: 'row', gap }}>
          {row.map((item, i) => (
            <View
              key={item.id}
              // A single column may shrink its long names, but fills the page.
              style={columns === 1 && { flex: 1, minWidth: 0 }}
            >
              {props.renderItem(item, index * columns + i)}
            </View>
          ))}
        </View>
      )}
    />
  );
}
