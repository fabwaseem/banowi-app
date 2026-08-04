import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import type { typography } from '@/theme/tokens';

type Variant = keyof typeof typography;
type Tone = 'primary' | 'secondary' | 'tertiary' | 'inverse' | 'accent' | 'danger' | 'success';

export type TextProps = RNTextProps & {
  variant?: Variant;
  tone?: Tone;
  align?: TextStyle['textAlign'];
  /** Prevents the OS font-size setting from breaking tight commerce layouts. */
  maxScale?: number;
};

/**
 * All app text goes through this. It keeps the type scale honest and stops
 * hardcoded colours from leaking past the theme.
 */
export function Text({
  variant = 'body',
  tone = 'primary',
  align,
  maxScale = 1.3,
  style,
  ...rest
}: TextProps) {
  const theme = useTheme();

  const color = {
    primary: theme.colors.textPrimary,
    secondary: theme.colors.textSecondary,
    tertiary: theme.colors.textTertiary,
    inverse: theme.colors.textInverse,
    accent: theme.colors.accent,
    danger: theme.colors.danger,
    success: theme.colors.success,
  }[tone];

  return (
    <RNText
      maxFontSizeMultiplier={maxScale}
      style={[theme.typography[variant] as TextStyle, { color, textAlign: align }, style]}
      {...rest}
    />
  );
}
