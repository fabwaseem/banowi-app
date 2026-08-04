/**
 * Banowi design tokens.
 *
 * The five brand colours come from `colors.svg` at the repo root:
 *   #1090D9 blue · #003159 navy · #FF6A3D orange · #F7F7F7 paper · #1E2430 ink
 *
 * Everything below is derived from those. Screens never reference a raw hex —
 * they read semantic names off the theme so light/dark stay in sync.
 */

import { Platform, type ViewStyle } from 'react-native';

// Not `as const` on purpose — literal hex types would infect every derived
// token and make the dark palette unassignable to the light palette's shape.
export const brand = {
  blue: '#1090D9',
  navy: '#003159',
  orange: '#FF6A3D',
  paper: '#F7F7F7',
  ink: '#1E2430',
};

// Deliberately not `as const`: the dark theme must be assignable to the same
// shape, and literal hex types would make every value its own type.
const lightColors = {
  // Surfaces, back to front.
  background: '#FFFFFF',
  surface: brand.paper,
  surfaceElevated: '#FFFFFF',
  surfaceSunken: '#EFF1F4',
  scrim: 'rgba(30, 36, 48, 0.45)',

  // Text, most to least prominent.
  textPrimary: brand.ink,
  textSecondary: '#5A6270',
  textTertiary: '#8A919E',
  textInverse: '#FFFFFF',

  border: '#E4E7EC',
  borderStrong: '#CFD4DD',

  // Actions.
  primary: brand.blue,
  primaryPressed: '#0C74B0',
  primarySubtle: '#E7F4FC',
  onPrimary: '#FFFFFF',

  accent: brand.orange,
  accentPressed: '#E5552A',
  accentSubtle: '#FFF0EB',
  onAccent: '#FFFFFF',

  navy: brand.navy,
  navySubtle: '#E6EDF3',

  // Status.
  success: '#129D6B',
  successSubtle: '#E4F6EF',
  danger: '#E03131',
  dangerSubtle: '#FDECEC',
  warning: '#F0A202',
  warningSubtle: '#FEF5E3',

  // Commerce-specific.
  priceSale: '#E03131',
  priceCompare: '#8A919E',
  ratingStar: '#F5A623',
  skeleton: '#E9ECF1',
  skeletonHighlight: '#F4F6F9',
};

/**
 * Dark theme. Brand blue and orange are both lightened — the raw values fail
 * WCAG AA against a dark background, and orange in particular reads muddy.
 */
const darkColors: typeof lightColors = {
  background: '#0B1220',
  surface: '#131B2B',
  surfaceElevated: '#1A2334',
  surfaceSunken: '#080D18',
  scrim: 'rgba(0, 0, 0, 0.6)',

  textPrimary: '#F2F5FA',
  textSecondary: '#A3ADBF',
  textTertiary: '#6E7994',
  textInverse: brand.ink,

  border: '#26314A',
  borderStrong: '#39455F',

  primary: '#3FA9E8',
  primaryPressed: '#68BEF0',
  primarySubtle: '#12283D',
  onPrimary: '#04121E',

  accent: '#FF8560',
  accentPressed: '#FF9C7D',
  accentSubtle: '#33190F',
  onAccent: '#2A0D04',

  navy: '#7FB4DA',
  navySubtle: '#111E2E',

  success: '#2BC58C',
  successSubtle: '#0D2A20',
  danger: '#FF6B6B',
  dangerSubtle: '#2E1414',
  warning: '#F5B93E',
  warningSubtle: '#2D2210',

  priceSale: '#FF6B6B',
  priceCompare: '#6E7994',
  ratingStar: '#F5A623',
  skeleton: '#1B2436',
  skeletonHighlight: '#243046',
};

/** 4pt grid. Every margin and pad in the app resolves to one of these. */
export const space = {
  none: 0,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  huge: 56,
} as const;

export const radius = {
  none: 0,
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  xxl: 28,
  pill: 999,
} as const;

/**
 * Plus Jakarta Sans.
 *
 * This used to be the platform default on the argument that a bundled face
 * costs bytes and risks a layout shift. The bytes are real (~250KB for four
 * weights) but the shift is not: the splash screen is held until `useFonts`
 * resolves in the root layout, so the first frame the shopper sees is already
 * in the right face. San Francisco and Roboto are good typefaces and they are
 * also what every other app on the phone uses — on a storefront, that is the
 * difference between looking like a shop and looking like a template.
 *
 * Custom faces do not synthesise weights reliably (Android fakes bold by
 * smearing the glyphs), so each weight is its own family and callers must go
 * through `fontForWeight` rather than setting `fontWeight` directly.
 */
export const fontFamily = {
  /** Outfit — headings and display numerals. */
  display: {
    regular: 'Outfit_400Regular',
    medium: 'Outfit_500Medium',
    semibold: 'Outfit_600SemiBold',
    bold: 'Outfit_700Bold',
  },
  /** Manrope — body copy, labels and prices. */
  body: {
    regular: 'Manrope_400Regular',
    medium: 'Manrope_500Medium',
    semibold: 'Manrope_600SemiBold',
    bold: 'Manrope_700Bold',
  },
} as const;

export type FontRole = keyof typeof fontFamily;

/** Resolves a role plus a weight from the type scale onto a loaded family. */
export function fontFor(role: FontRole, weight: string | number | undefined): string {
  const family = fontFamily[role];
  switch (String(weight)) {
    case '500':
      return family.medium;
    case '600':
      return family.semibold;
    case '700':
    case '800':
    case '900':
      return family.bold;
    default:
      return family.regular;
  }
}

export const typography = {
  display: { fontSize: 32, lineHeight: 38, fontWeight: '700', letterSpacing: -0.6 },
  h1: { fontSize: 26, lineHeight: 32, fontWeight: '700', letterSpacing: -0.4 },
  h2: { fontSize: 21, lineHeight: 27, fontWeight: '700', letterSpacing: -0.3 },
  h3: { fontSize: 17, lineHeight: 23, fontWeight: '600', letterSpacing: -0.2 },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400', letterSpacing: 0 },
  bodyMedium: { fontSize: 15, lineHeight: 22, fontWeight: '500', letterSpacing: 0 },
  callout: { fontSize: 14, lineHeight: 20, fontWeight: '400', letterSpacing: 0 },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500', letterSpacing: 0.1 },
  overline: { fontSize: 11, lineHeight: 14, fontWeight: '700', letterSpacing: 0.8 },
  // Tabular figures keep prices from jittering as quantities change.
  price: { fontSize: 17, lineHeight: 22, fontWeight: '700', letterSpacing: -0.2 },
  priceLarge: { fontSize: 24, lineHeight: 30, fontWeight: '700', letterSpacing: -0.4 },
} as const;

/**
 * Which face each variant is set in — Outfit for anything that acts as a
 * heading, Manrope for anything that acts as copy. Kept out of `typography`
 * itself because that object is spread straight into a `TextStyle`, and a
 * stray non-style key there would be silently ignored on some renderers and
 * warn on others.
 *
 * `priceLarge` is display on purpose: the hero price on a product page is
 * doing the job of a headline, while inline `price` sits in running copy.
 */
export const typographyRole: Record<keyof typeof typography, FontRole> = {
  display: 'display',
  h1: 'display',
  h2: 'display',
  h3: 'display',
  overline: 'display',
  priceLarge: 'display',
  body: 'body',
  bodyMedium: 'body',
  callout: 'body',
  caption: 'body',
  price: 'body',
};

/**
 * Elevation. iOS gets a soft shadow, Android gets native elevation — mixing the
 * two produces the muddy double-shadow that makes cross-platform apps look off.
 */
export const elevation = (level: 0 | 1 | 2 | 3): ViewStyle => {
  if (level === 0) return {};
  if (Platform.OS === 'android') return { elevation: level * 3 };

  const ios = {
    1: { shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
    2: { shadowOpacity: 0.1, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
    3: { shadowOpacity: 0.14, shadowRadius: 28, shadowOffset: { width: 0, height: 12 } },
  }[level];

  return { shadowColor: brand.ink, ...ios };
};

/** Motion. Durations are short on purpose — this app should feel instant. */
export const motion = {
  instant: 90,
  fast: 160,
  base: 240,
  slow: 360,
  /** iOS-native spring. Used for anything the finger drives. */
  spring: { damping: 18, stiffness: 220, mass: 0.7 },
  springSoft: { damping: 22, stiffness: 140, mass: 0.9 },
} as const;

export const layout = {
  screenPadding: space.base,
  cardGap: space.md,
  headerHeight: 52,
  touchTarget: 44,
  /**
   * Floating tab bar. It hovers over content rather than sitting in a docked
   * strip, so `height + inset` is also the amount every tab screen has to pad
   * its scroll content by — see `useTabBarSpace`.
   */
  /**
   * `pillRadius` is `radius - (height - pillHeight) / 2`, which is the rule
   * for concentric corners: an inner radius equal to the outer radius minus
   * the gap between them keeps the two curves parallel. Matching them exactly
   * (or leaving the pill fully rounded) is what makes nested rounded shapes
   * look slightly off without it being obvious why.
   */
  tabBar: { height: 62, inset: 12, radius: 20, pillHeight: 46, pillRadius: 12 },
} as const;

/**
 * Gradients, as tuples for expo-linear-gradient.
 *
 * Used sparingly and only where they do work: scrims that guarantee text
 * contrast over unpredictable product photography, and the two hero surfaces.
 * A gradient on every card is how an app starts looking like a 2014 template.
 */
export const gradients = {
  /** Bottom-up scrim so white text stays legible over any product image. */
  imageScrim: ['transparent', 'rgba(11,18,32,0.00)', 'rgba(11,18,32,0.72)'] as const,
  /** Brand gradient for the hero and primary promotional surfaces. */
  brand: ['#1090D9', '#0A6FA8', '#003159'] as const,
  /** Warm gradient for offer/urgency surfaces. */
  offer: ['#FF8A5C', '#FF6A3D', '#E5552A'] as const,
  /** Neutral shimmer base for loading states over dark hero areas. */
  night: ['#12203A', '#0B1220'] as const,
} as const;

export const gradientLocations = {
  imageScrim: [0, 0.45, 1] as const,
};

export type ThemeColors = typeof lightColors;

export const themes = {
  light: { colors: lightColors, isDark: false },
  dark: { colors: darkColors, isDark: true },
} as const;

export const shared = {
  space,
  radius,
  typography,
  elevation,
  motion,
  layout,
  fontFamily,
  brand,
  gradients,
  gradientLocations,
};

export type Theme = {
  colors: ThemeColors;
  isDark: boolean;
} & typeof shared;
