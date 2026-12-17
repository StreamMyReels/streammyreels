import type { Colors } from './colors';
import type { Scheme } from './scheme';

export interface Theme {
  scheme: Scheme;
  colors: Colors;
  toggle: () => void;
}
