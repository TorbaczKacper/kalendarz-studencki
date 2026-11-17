import { useColorScheme } from 'react-native';

import { useSettings } from '@/features/settings/store';

export const Colors = {
  light: {
    text: '#0B0D10',
    textSecondary: '#5F6670',
    background: '#F4F5F7',
    card: '#FFFFFF',
    cardElevated: '#ECEEF1',
    border: '#DDE0E4',
    primary: '#6D3FE0',
    primaryText: '#FFFFFF',
    success: '#1FA855',
    danger: '#E5484D',
    warning: '#E59B00',
  },
  dark: {
    text: '#F2F4F7',
    textSecondary: '#9AA1AB',
    background: '#0E1013',
    card: '#181B20',
    cardElevated: '#22262C',
    border: '#2A2F36',
    primary: '#8B62F5',
    primaryText: '#FFFFFF',
    success: '#2BC46A',
    danger: '#FF6369',
    warning: '#FFB224',
  },
} as const;

export type ThemeColors = { [K in keyof typeof Colors.light]: string };

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const Radius = {
  sm: 6,
  md: 10,
  lg: 14,
  pill: 999,
} as const;

/** Schemat kolorów z uwzględnieniem ustawienia użytkownika (system/jasny/ciemny). */
export function useResolvedScheme(): 'light' | 'dark' {
  const system = useColorScheme();
  const preference = useSettings((s) => s.theme);
  if (preference === 'system') return system === 'dark' ? 'dark' : 'light';
  return preference;
}

export function useTheme(): ThemeColors {
  return Colors[useResolvedScheme()];
}
