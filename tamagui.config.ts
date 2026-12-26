import { Platform } from 'react-native';
import { createFont, createTamagui, createTokens } from 'tamagui';
import { palette } from './src/shared/theme/tokens';

const font = createFont({
  family: Platform.OS === 'web' ? 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif' : Platform.OS === 'android' ? 'sans-serif' : 'System',
  size: { 1: 12, 2: 13, 3: 15, 4: 16, 5: 18, 6: 20, 7: 24, 8: 30, true: 16 },
  lineHeight: { 1: 16, 2: 18, 3: 21, 4: 23, 5: 25, 6: 27, 7: 31, 8: 38, true: 23 },
  weight: { 1: '400', 2: '500', 3: '600', 4: '700', 5: '800', true: '400' },
  letterSpacing: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, true: 0 },
});

const config = createTamagui({
  tokens: createTokens({
    size: { 0: 0, 1: 20, 2: 30, 3: 36, 4: 44, 5: 52, 6: 60, true: 44 },
    space: { 0: 0, 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, true: 16 },
    radius: { 0: 0, 1: 5, 2: 8, 3: 10, 4: 12, 5: 16, 6: 20, true: 12 },
    zIndex: { 0: 0, 1: 10, 2: 20, 3: 30, 4: 50, true: 0 },
    color: palette,
  }),
  fonts: { body: font, heading: font },
  settings: { defaultFont: 'body', onlyAllowShorthands: false, allowedStyleValues: false },
  themes: {
    light: {
      background: palette.surface,
      backgroundHover: palette.surfaceAlt,
      backgroundPress: palette.primaryLight,
      backgroundFocus: palette.surfaceAlt,
      color: palette.text,
      colorHover: palette.text,
      colorPress: palette.primary,
      colorFocus: palette.text,
      borderColor: palette.border,
      borderColorHover: palette.borderStrong,
      borderColorPress: palette.primary,
      borderColorFocus: palette.primary,
      placeholderColor: palette.mutedText,
      shadowColor: '#00000020',
      accentBackground: palette.primary,
    },
  },
});

export default config;

declare module 'tamagui' {
  interface TamaguiCustomConfig extends AppConfig {}
}

type AppConfig = typeof config;
