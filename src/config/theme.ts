import { MD3LightTheme, MD3DarkTheme, configureFonts } from 'react-native-paper';
import type { MD3Theme } from 'react-native-paper';

const fontConfig = {
  fontFamily: 'System',
};

const fonts = configureFonts({ config: fontConfig });

// StudyProof brand colors
const brandColors = {
  primary: '#4F46E5',       // Indigo 600
  primaryLight: '#818CF8',  // Indigo 400
  primaryDark: '#3730A3',   // Indigo 800
  secondary: '#10B981',     // Emerald 500
  secondaryLight: '#6EE7B7', // Emerald 300
  accent: '#F59E0B',        // Amber 500
  success: '#22C55E',       // Green 500
  warning: '#F59E0B',       // Amber 500
  error: '#EF4444',         // Red 500
  streak: '#F97316',        // Orange 500
};

export const lightTheme: MD3Theme = {
  ...MD3LightTheme,
  fonts,
  colors: {
    ...MD3LightTheme.colors,
    primary: brandColors.primary,
    primaryContainer: '#E0E7FF',
    secondary: brandColors.secondary,
    secondaryContainer: '#D1FAE5',
    tertiary: brandColors.accent,
    tertiaryContainer: '#FEF3C7',
    error: brandColors.error,
    errorContainer: '#FEE2E2',
    background: '#F8FAFC',
    surface: '#FFFFFF',
    surfaceVariant: '#F1F5F9',
    onPrimary: '#FFFFFF',
    onPrimaryContainer: '#3730A3',
    onSecondary: '#FFFFFF',
    onSecondaryContainer: '#065F46',
    onTertiary: '#FFFFFF',
    onBackground: '#0F172A',
    onSurface: '#0F172A',
    onSurfaceVariant: '#475569',
    outline: '#CBD5E1',
    outlineVariant: '#E2E8F0',
  },
};

export const darkTheme: MD3Theme = {
  ...MD3DarkTheme,
  fonts,
  colors: {
    ...MD3DarkTheme.colors,
    primary: brandColors.primaryLight,
    primaryContainer: '#312E81',
    secondary: brandColors.secondaryLight,
    secondaryContainer: '#064E3B',
    tertiary: brandColors.accent,
    tertiaryContainer: '#78350F',
    error: '#FCA5A5',
    errorContainer: '#7F1D1D',
    background: '#0F172A',
    surface: '#1E293B',
    surfaceVariant: '#334155',
    onPrimary: '#1E1B4B',
    onPrimaryContainer: '#C7D2FE',
    onSecondary: '#022C22',
    onSecondaryContainer: '#A7F3D0',
    onTertiary: '#451A03',
    onBackground: '#F1F5F9',
    onSurface: '#F1F5F9',
    onSurfaceVariant: '#94A3B8',
    outline: '#475569',
    outlineVariant: '#334155',
  },
};

export { brandColors };
