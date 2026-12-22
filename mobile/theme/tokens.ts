/**
 * "Warm Horizon" v1 design tokens.
 *
 * Source of truth: Notion "🎨 Design System — Warm Horizon v1" (§2 palette,
 * §3 typography, §4 shape / elevation / spacing). Figma file
 * QFBy43S0K6o6oLzspnEgLg, page "01 · Design System", is the visual reference.
 *
 * Components must read every colour, size, radius and spacing value from
 * here — no raw hex values or magic numbers in component styles.
 */
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const color = {
  // Brand
  primary: '#FF6B4A', // Coral — primary buttons, key CTAs, progress fills
  primaryPress: '#E8502F',
  primaryTint: '#FFF0EC',
  accent: '#FFC24B', // Sand — "You" tag, badges, highlights
  accentTint: '#FFF6E3',
  accentInk: '#8A6D1E', // text on accentTint ("3 of 5 voted")

  // Secondary
  secondary: '#00B8A9', // Teal — links, focus ring, ghost outline, info
  secondaryButton: '#007D73', // filled teal buttons with white text (contrast)
  secondaryTint: '#E5F7F5',

  // Warm neutrals
  ink: '#2B2320', // body text, headings, text on Coral
  ink2: '#6B5E57', // secondary text, metadata
  inkMuted: '#A89B93', // placeholders / hints only, never real content
  surface: '#FFFDFB', // screen background
  card: '#FFFFFF',
  panel: '#FFF4EE', // sunk panels, input rest background, tracks
  border: '#EFE4DC',
  white: '#FFFFFF',

  // Semantic
  errorTint: '#FDECEC', // background of form-level error banners
  success: '#3DBE6E',
  successTint: '#E7F7EE',
  successInk: '#1E7B45',
  warning: '#FFA424',
  error: '#E5484D',
  info: '#00B8A9',
  closedTint: '#F0EBE7',

  // Splash "sunset horizon" gradient (peach → coral)
  gradientStart: '#FFB37B',
  gradientEnd: '#FF6B4A',

  // Overlays on the sunset gradient
  cloud: 'rgba(255,255,255,0.28)',
  onGradientMuted: 'rgba(43,35,32,0.72)',
  dot: 'rgba(255,255,255,0.85)',

  shadow: '#2B2320',
} as const;

/**
 * Mascot + logo palette (design spec §8: "recolour, don't redraw").
 * Cap crown teal, brim/frames ink, stripe coral, face sand, lenses coral tint.
 */
export const mascot = {
  face: color.accent,
  faceLight: '#FFE0A3', // hands, cap badge
  nose: '#F5A524',
  mouth: '#8A4B1E',
  cheek: '#FF8A70',
  capCrown: color.secondary,
  capBrim: color.ink,
  capStripe: color.primary,
  lensFrame: color.ink,
  lens: '#FFB4A2',
  uniform: color.secondary,
  uniformShade: color.secondaryButton,
  uniformButton: color.secondaryTint,
  legs: color.ink,
  shoes: '#1A1412',
  // Plane
  planeBody: '#FFFFFF',
  planeShade: '#F3E9E2',
  planeWing: '#EADDD4',
  planeWindow: '#FFD1C4',
  planeStripe: color.secondary,
  wheel: color.inkMuted,
  wheelHub: color.ink2,
} as const;

/** Categorical ramp for vote-result bars; assign by option index, wraps after 6. */
export const voteBarColors = [
  '#FF6B4A', '#00B8A9', '#FFC24B', '#B25FA6', '#4C9BE8', '#7BC043',
] as const;

export function voteBarColor(index: number): string {
  return voteBarColors[index % voteBarColors.length];
}

/** System stack for v1 (no font dependency). v2 plans Nunito or Rubik. */
const fontFamily = Platform.select({ ios: 'System', default: undefined });

function textStyle(fontSize: number, fontWeight: TextStyle['fontWeight'], lineHeight: number): TextStyle {
  return { fontFamily, fontSize, fontWeight, lineHeight: Math.round(fontSize * lineHeight) };
}

/** Type ramp. Floors: body ≥ 16, caption ≥ 14. No letter-spacing (tight tracking reads cold). */
export const type = {
  display: textStyle(30, '800', 1.25),
  h2: textStyle(22, '700', 1.25),
  h3: textStyle(18, '700', 1.3),
  body: textStyle(16, '400', 1.4),
  bodyStrong: textStyle(16, '600', 1.4),
  label: textStyle(15, '600', 1.3),
  caption: textStyle(14, '500', 1.35),
  button: textStyle(17, '700', 1.2),
} as const;

export const radius = {
  xs: 8,
  sm: 12,
  md: 16, // buttons, inputs, small rows
  lg: 20, // cards
  xl: 28, // bottom sheets
  pill: 999,
} as const;

/** Spacing scale (px): 4 · 8 · 12 · 16 · 20 · 24 · 32 · 40. */
export const space = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;

export const layout = {
  screenPaddingH: space.lg, // 20
  controlHeight: 52, // buttons + inputs
  minTouchTarget: 48,
  iconSize: 24,
  iconStroke: 2,
} as const;

/** Card shadow: 0 4 16 rgba(43,35,32,0.06). */
export const elevation = {
  card: {
    shadowColor: color.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  } satisfies ViewStyle,
  raised: {
    shadowColor: color.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  } satisfies ViewStyle,
} as const;

/** Transition timings (ms), ease-out. */
export const motion = {
  fast: 180,
  base: 220,
  slow: 240,
} as const;

export const tokens = { color, mascot, voteBarColors, type, radius, space, layout, elevation, motion } as const;
export type Tokens = typeof tokens;
export default tokens;
