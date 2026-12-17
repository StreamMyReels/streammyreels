import { useWindowDimensions } from 'react-native';

const MIN_CARD_WIDTH = 290;
const GAP = 18;

/** How the page fills the window, from a phone to a wide screen. */
export function usePage() {
  const { width, height } = useWindowDimensions();
  const narrow = width < 720;
  const padding = narrow ? 16 : 32;
  const content = width - 2 * padding;
  const columns = Math.max(
    1,
    Math.floor((content + GAP) / (MIN_CARD_WIDTH + GAP)),
  );
  // Rounded down: a sum one pixel too wide would break the row.
  const cardWidth = Math.floor((content - GAP * (columns - 1)) / columns);
  return { narrow, padding, gap: GAP, height, columns, cardWidth };
}
