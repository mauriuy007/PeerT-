import React from "react";
import Svg, { Circle, Rect, Ellipse, Path, Line } from "react-native-svg";
import { color, mascot } from "../theme/tokens";

type Props = {
  /** Rendered width/height in px (viewBox is square, so this sets both). */
  size?: number;
  /** Include the three "speed lines" to the left of the head for an in-motion feel. */
  showSpeedLines?: boolean;
  /** Stroke color for the speed lines. Defaults to brand teal for light backgrounds. */
  speedLineColor?: string;
};

/**
 * Compact mark distilled from the PeerTSplash mascot's head (goggles, teal
 * cap with coral stripe, sand skin — Warm Horizon §8). Meant for small/reusable placements —
 * e.g. the AuthScreen header — where the full animated mascot doesn't fit.
 */
export default function PilotBadge({
  size = 64,
  showSpeedLines = false,
  speedLineColor = color.secondary,
}: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      {showSpeedLines && (
        <>
          <Path
            d="M10 80 Q25 82 40 84"
            stroke={speedLineColor}
            strokeWidth={5}
            strokeLinecap="round"
            fill="none"
            opacity={0.8}
          />
          <Path
            d="M4 100 Q22 101 42 102"
            stroke={speedLineColor}
            strokeWidth={6}
            strokeLinecap="round"
            fill="none"
            opacity={0.55}
          />
          <Path
            d="M14 120 Q28 121 40 122"
            stroke={speedLineColor}
            strokeWidth={4}
            strokeLinecap="round"
            fill="none"
            opacity={0.35}
          />
        </>
      )}

      {/* CABEZA */}
      <Circle cx={100} cy={95} r={42} fill={mascot.face} />

      {/* SOMBRERO */}
      <Ellipse cx={100} cy={62} rx={40} ry={10} fill={mascot.capBrim} />
      <Rect x={64} y={52} width={72} height={20} rx={11} fill={mascot.capBrim} />
      <Ellipse cx={100} cy={52} rx={31} ry={10} fill={mascot.capCrown} />
      <Rect x={64} y={68} width={72} height={7} rx={3.5} fill={mascot.capStripe} />
      <Circle cx={100} cy={57} r={6} fill={mascot.faceLight} />

      {/* LENTES */}
      <Rect x={70} y={88} width={26} height={18} rx={8} fill={mascot.lensFrame} />
      <Rect x={104} y={88} width={26} height={18} rx={8} fill={mascot.lensFrame} />
      <Line x1={96} y1={97} x2={104} y2={97} stroke={mascot.lensFrame} strokeWidth={4} />
      <Rect x={73} y={91} width={20} height={12} rx={6} fill={mascot.lens} opacity={0.95} />
      <Rect x={107} y={91} width={20} height={12} rx={6} fill={mascot.lens} opacity={0.95} />

      {/* CARA */}
      <Ellipse cx={100} cy={108} rx={5} ry={4} fill={mascot.nose} />
      <Path
        d="M88 116 Q100 128 112 116"
        stroke={mascot.mouth}
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
      />
    </Svg>
  );
}
