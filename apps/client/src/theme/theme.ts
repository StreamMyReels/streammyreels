import type { Colors } from './colors';
import type { Scheme } from './scheme';
import type { ThemeChoice } from './theme-choice';

export interface Theme {
  scheme: Scheme;
  colors: Colors;
  choice: ThemeChoice;
  /** What `switchTheme` picks. */
  next: ThemeChoice;
  switchTheme: () => void;
}
