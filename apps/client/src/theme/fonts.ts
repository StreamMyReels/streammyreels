import { Platform } from 'react-native';

// These fonts have Latin, Greek and Cyrillic letters. Phones use a font of
// their own for all others. A browser has to be told, or it uses a serif one.
const font = (name: string, fallback = 'system-ui, sans-serif') =>
  Platform.OS === 'web' ? `${name}, ${fallback}` : name;

/** Each weight is a font of its own: never combine these with fontWeight. */
export const fonts = {
  text: font('IBMPlexSans_400Regular'),
  medium: font('IBMPlexSans_500Medium'),
  bold: font('IBMPlexSans_600SemiBold'),
  heading: font('IBMPlexSansCondensed_600SemiBold'),
  mono: font('IBMPlexMono_400Regular', 'ui-monospace, system-ui, monospace'),
};
