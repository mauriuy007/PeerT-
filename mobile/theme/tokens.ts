/**
 * "Departures board" design tokens.
 *
 * The group has its own airport board: signal yellow for the trip that comes
 * next, ink for actions, flat rows instead of cards, and B612 (the typeface
 * drawn for Airbus cockpit displays).
 *
 * Components must read every colour, size, radius and spacing value from
 * here — no raw hex values or magic numbers in component styles.
 *
 * Contrast: text pairs are ≥ 4.5:1, control borders and focus ≥ 3:1. Signal
 * yellow is a ground, never a text, icon or border colour on a light surface.
 */
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

const light = {
  // Signal: the next trip, highlights. Always carries `ink` on top.
  signal: '#FFC400',
  signalPress: '#E6B000',
  onSignal: '#17181A',

  // Action: filled buttons
  action: '#17181A',
  actionPress: '#3A3D41',
  onAction: '#FFC400',
  disabled: '#DCDDD8',
  onDisabled: '#55585C',

  // Keyboard / pointer focus and control outlines
  focus: '#17181A',
  controlBorder: '#7C8085',

  // Split-flap tiles
  flap: '#17181A',
  onFlap: '#FFC400',
  flapSeam: '#000000',

  // Brand aliases: a ground that carries `ink` text
  primary: '#FFC400',
  primaryPress: '#E6B000',
  primaryTint: '#FFF1C2',
  accent: '#FFC400', // "You" tag, badges, highlights
  accentTint: '#FFF1C2',
  accentInk: '#5C4600', // text on accentTint

  // Quiet controls: links, ghost buttons
  secondary: '#55585C',
  secondaryButton: '#17181A',
  secondaryTint: '#E6E6E1',

  // Neutrals
  ink: '#17181A', // body text, headings
  ink2: '#55585C', // secondary text, metadata
  inkMuted: '#666A6F', // placeholders / hints
  surface: '#F5F5F2', // screen background
  card: '#FFFFFF', // rows, inputs
  panel: '#EAEAE5', // pressed rows, sunk panels
  border: '#D5D6D2', // row dividers
  white: '#FFFFFF',

  // Semantic
  errorTint: '#FBE9E7',
  success: '#0B6B3A',
  successTint: '#E1F1E7',
  successInk: '#0B6B3A',
  warning: '#8A5A00',
  error: '#B3261E',
  info: '#17181A',
  closedTint: '#E6E6E1',

  shadow: '#17181A',
  scrim: 'rgba(23, 24, 26, 0.6)', // behind dialogs
};

export type Palette = typeof light;

/** Ready but not switched on yet: the app is locked to light in app.json. */
const dark: Palette = {
  signal: '#FFC400',
  signalPress: '#E6B000',
  onSignal: '#17181A',

  action: '#FFC400',
  actionPress: '#E6B000',
  onAction: '#17181A',
  disabled: '#34373B',
  onDisabled: '#B3B6BA',

  focus: '#FFC400',
  controlBorder: '#74797F',

  flap: '#000000',
  onFlap: '#FFC400',
  flapSeam: '#34373B',

  primary: '#FFC400',
  primaryPress: '#E6B000',
  primaryTint: '#3A2F0A',
  accent: '#FFC400',
  accentTint: '#3A2F0A',
  accentInk: '#FFD95C',

  secondary: '#B3B6BA',
  secondaryButton: '#F7F6F0',
  secondaryTint: '#2A2D31',

  ink: '#F7F6F0',
  ink2: '#B3B6BA',
  inkMuted: '#9A9EA3',
  surface: '#101113',
  card: '#1B1D20',
  panel: '#26292D',
  border: '#34373B',
  white: '#FFFFFF',

  errorTint: '#3A1D1B',
  success: '#5FD08D',
  successTint: '#16301F',
  successInk: '#5FD08D',
  warning: '#F2B84B',
  error: '#FF8A80',
  info: '#F7F6F0',
  closedTint: '#2A2D31',

  shadow: '#000000',
  scrim: 'rgba(0, 0, 0, 0.7)',
};

export const palettes = { light, dark } as const;

export const color = palettes.light;

/**
 * The PeerT pilot. Same in both themes: the ink outline separates him from
 * any ground, including signal yellow.
 */
export const mascot = {
  outline: '#17181A',
  face: '#FFD58A', // sand
  faceLight: '#FFE9BF', // hands
  nose: '#F0A93C',
  mouth: '#17181A',
  cheek: '#F08A6C',
  capCrown: '#0E7C80', // teal
  capBrim: '#17181A',
  capStripe: '#E5482D', // coral
  capBadge: '#FFC400',
  lensFrame: '#17181A',
  lens: '#FFF3EE',
  eye: '#17181A',
  uniform: '#0E7C80',
  uniformShade: '#0A5F63',
  uniformButton: '#FFC400',
  // Props
  planeBody: '#FFFFFF',
  planeShade: '#DDDEDA',
  planeWindow: '#BFE3E4',
  planeStripe: '#E5482D',
  suitcase: '#E5482D',
  suitcaseLining: '#FFF3EE',
} as const;

/** Categorical ramp for vote-result bars; assign by option index, wraps after 6. */
export const voteBarColors = [
  '#FFC400', '#0E7C80', '#E5482D', '#6B4C9A', '#3C7DC4', '#5E9732',
] as const;

export function voteBarColor(index: number): string {
  return voteBarColors[index % voteBarColors.length];
}

/**
 * Ships 400 and 700 only. Native: embedded by the expo-font plugin (app.json).
 * Web: declared in platform/setup.web.ts, with a fallback while it downloads.
 */
const fontFamily = Platform.OS === 'web' ? 'B612, Verdana, sans-serif' : 'B612';

function textStyle(fontSize: number, fontWeight: '400' | '700', lineHeight: number): TextStyle {
  return { fontFamily, fontSize, fontWeight, lineHeight: Math.round(fontSize * lineHeight) };
}

/** Type ramp. Floors: body ≥ 16, caption ≥ 14. */
export const type = {
  flap: textStyle(60, '700', 1.2),
  wordmark: textStyle(40, '700', 1.2),
  display: textStyle(28, '700', 1.25),
  count: textStyle(26, '700', 1.2),
  h2: textStyle(20, '700', 1.3),
  h3: textStyle(18, '700', 1.3),
  body: textStyle(16, '400', 1.45),
  bodyStrong: textStyle(16, '700', 1.45),
  label: textStyle(15, '700', 1.35),
  caption: textStyle(14, '400', 1.4),
  button: textStyle(16, '700', 1.25),
} as const;

/** Signage is square: one tight radius, plus pill for avatars and dots. */
export const radius = {
  xs: 2,
  sm: 4,
  md: 4,
  lg: 4,
  xl: 4,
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
  /** Left column of a board row: countdown or country code. */
  leadWidth: 60,
  /** Keeps rows and forms readable on tablets. */
  maxContentWidth: 640,
  dialogWidth: 400,
} as const;

/** Nothing at rest casts a shadow; `raised` is for what floats (menus, sheets). */
export const elevation = {
  card: {} satisfies ViewStyle,
  raised: {
    shadowColor: color.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 8,
  } satisfies ViewStyle,
} as const;

/** Outline drawn outside a focused control, so it reads on any fill. */
export const focusRing = {
  outlineColor: color.focus,
  outlineStyle: 'solid',
  outlineWidth: 2,
  outlineOffset: 2,
} as const satisfies ViewStyle;

/** Transition timings (ms), ease-out. `flap` is one split-flap turn. */
export const motion = {
  flap: 70,
  fast: 180,
  base: 220,
  slow: 240,
} as const;

export const tokens = {
  color, mascot, voteBarColors, type, radius, space, layout, elevation, focusRing, motion,
} as const;
export type Tokens = typeof tokens;
export default tokens;
