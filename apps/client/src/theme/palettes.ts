import type { Colors } from './colors';
import type { Scheme } from './scheme';

const shared = { accent: '#ffb703', onAccent: '#14213d' };

export const palettes: Record<Scheme, Colors> = {
  light: {
    ...shared,
    background: '#f4f5f8',
    surface: '#ffffff',
    field: '#ffffff',
    border: '#dcdfe8',
    fieldBorder: '#858ca0',
    text: '#14213d',
    muted: '#586079',
    danger: '#b3261e',
    placeholder: '#e6e9f1',
  },
  dark: {
    ...shared,
    background: '#0b1120',
    surface: '#141d33',
    field: '#0f172a',
    border: '#26314d',
    fieldBorder: '#64708f',
    text: '#eef1f8',
    muted: '#a3adc4',
    danger: '#ff9a8f',
    placeholder: '#1d2842',
  },
};
