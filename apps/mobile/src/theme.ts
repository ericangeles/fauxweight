import { Platform } from 'react-native';

export const colors = {
  paper: '#F6F1E7',
  ink: '#2B2A28',
  muted: '#7A7264',
  wood: '#8A6A3B',
  string: '#6B6253',
  balanced: '#3F8F5A',
  unbalanced: '#C0573E',
  placed: '#D9822B',
  given: '#3A3F4B',
  emptyRing: '#B9AE9A',
  selected: '#2F6FD6',
  white: '#FFFFFF',
  card: '#FBF8F2',
  tick: '#F6F1E7',
  cardBorder: '#E3DACB',
} as const;

export const fontFamily = Platform.select({ ios: 'Helvetica', default: 'sans-serif' });
