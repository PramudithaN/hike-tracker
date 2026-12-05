// lib/theme.ts — Light & Dark Editorial Nature-Tech design tokens + useAppTheme()
import { Platform, ViewStyle, useColorScheme } from 'react-native';
import { useThemeStore } from '@/store';

export const COLORS = {
  // Light editorial surfaces
  bg: '#F6F7F4',
  surface: '#FFFFFF',
  surfaceMuted: '#EFEFEA',
  surfaceSoft: '#EAECE5',
  border: '#E4E6DF',

  // Deep Forest & Charcoal
  forest: '#1B3B22',
  forestMid: '#23492B',
  forestDeep: '#111912',
  forestCard: '#1A241A',
  forestBorder: '#2C3B2C',
  charcoal: '#141514',

  // Electric Moss / Lime Accent
  lime: '#C4F053',
  limeHover: '#B5E342',
  limeSoft: '#EBF8C4',
  sage: '#7A9A78',

  // Typography
  textPrimary: '#141514',
  textSecondary: '#666B63',
  textMuted: '#959B91',
  textOnDark: '#FFFFFF',
  textOnDarkMuted: '#9FB09D',

  // Semantic
  danger: '#D94343',
  dangerBg: '#FCECEC',
  amber: '#E5A93B',
  amberBg: '#FDF4E1',
} as const;

export const DARK_COLORS = {
  ...COLORS,
  bg: '#0b0d0c',
  surface: '#121513',
  surfaceMuted: '#191D1B',
  surfaceSoft: '#202623',
  border: '#252B28',
  forestDeep: '#0b0d0c',
  forestCard: '#141816',
  forestBorder: '#242B27',
  textPrimary: '#F3F6F2',
  textSecondary: '#A8B8A6',
  textMuted: '#738571',
  dangerBg: '#3A1A1A',
  amberBg: '#332814',
} as const;

export type AppColors = { [K in keyof typeof COLORS]: string };

export function useAppTheme() {
  const systemScheme = useColorScheme();
  const { themeMode, setThemeMode, toggleTheme } = useThemeStore();

  const isDark =
    themeMode === 'dark' ? true : themeMode === 'light' ? false : systemScheme === 'dark';

  const colors: AppColors = isDark ? DARK_COLORS : COLORS;

  return {
    isDark,
    themeMode,
    setThemeMode,
    toggleTheme: () => toggleTheme(isDark),
    colors,
  };
}

// Dark #0b0d0c Google Maps style for Android (high-contrast roads & green parks/accents)
export const DARK_GOOGLE_MAP_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#0b0d0c' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#b8c4bc' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0b0d0c' }] },
  {
    featureType: 'administrative.locality',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#c4f053' }],
  },
  {
    featureType: 'poi.park',
    elementType: 'geometry',
    stylers: [{ color: '#142617' }],
  },
  {
    featureType: 'road',
    elementType: 'geometry',
    stylers: [{ color: '#1d2420' }],
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry',
    stylers: [{ color: '#2c4430' }],
  },
  {
    featureType: 'water',
    elementType: 'geometry',
    stylers: [{ color: '#0b161a' }],
  },
];

export const RADII = {
  sm: 10,
  md: 16,
  lg: 24,
  xl: 30,
  pill: 999,
} as const;

export const SHADOWS: Record<'card' | 'floating' | 'sheet', ViewStyle> = {
  card: Platform.select({
    web: {
      boxShadow: '0 2px 12px rgba(20, 21, 20, 0.05)',
    } as ViewStyle,
    default: {
      shadowColor: '#141514',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 10,
      elevation: 2,
    },
  }),
  floating: Platform.select({
    web: {
      boxShadow: '0 6px 20px rgba(20, 21, 20, 0.14)',
    } as ViewStyle,
    default: {
      shadowColor: '#141514',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.14,
      shadowRadius: 14,
      elevation: 6,
    },
  }),
  sheet: Platform.select({
    web: {
      boxShadow: '0 -4px 24px rgba(17, 25, 18, 0.12)',
    } as ViewStyle,
    default: {
      shadowColor: '#111912',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.12,
      shadowRadius: 16,
      elevation: 10,
    },
  }),
};

export const TRAIL_IMAGES = {
  heroForest:
    'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1000&q=80',
  ridgeTrail:
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=80',
  mossCreek:
    'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=700&q=80',
  mistyValley:
    'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=700&q=80',
} as const;
