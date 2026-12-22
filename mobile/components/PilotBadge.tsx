import React from 'react';
import Svg, { G, Path } from 'react-native-svg';
import PilotHead from './pilot/PilotHead';
import { color } from '../theme/tokens';

type Props = {
  /** Rendered width/height in px (viewBox is square, so this sets both). */
  size?: number;
  /** Include the three "speed lines" to the left of the head for an in-motion feel. */
  showSpeedLines?: boolean;
  /** Stroke color for the speed lines. */
  speedLineColor?: string;
};

/** Below this the face switches to its reduced drawing. */
const SMALL_MAX = 40;

/** The pilot's head as a compact mark. Reads down to 32 px. */
export default function PilotBadge({
  size = 64,
  showSpeedLines = false,
  speedLineColor = color.ink,
}: Props) {
  const head = <PilotHead small={size <= SMALL_MAX} />;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {showSpeedLines ? (
        <>
          <Path d="M8 42 H24 M2 56 H20 M8 70 H22" stroke={speedLineColor} strokeWidth={4} strokeLinecap="round" />
          <G transform="translate(24 12) scale(0.76)">{head}</G>
        </>
      ) : head}
    </Svg>
  );
}
