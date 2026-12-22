import React from 'react';
import Animated, { useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import { Circle, G, Line, Path } from 'react-native-svg';
import { mascot as m } from '../../theme/tokens';

export type PilotMood = 'greeting' | 'loading' | 'empty' | 'error' | 'success';

type Props = {
  mood?: PilotMood;
  /** Drops nose, cheeks and badge and thickens the lines, for ≤ 40 px. */
  small?: boolean;
  /** Horizontal eye offset, animated while loading. */
  look?: SharedValue<number>;
};

const AnimatedG = Animated.createAnimatedComponent(G);

const LENS_Y = 67;
const LENS_X = [35, 65];

const MOUTH: Record<PilotMood, string> = {
  greeting: 'M39 83 Q50 92 61 83',
  loading: 'M43 86 L57 86',
  empty: 'M42 85 Q50 89 58 85',
  error: 'M41 88 Q45.5 82 50 86 Q54.5 90 59 84',
  success: 'M39 83 Q50 95 61 83 Z',
};

/**
 * The pilot's head on a 100 × 100 grid: the only drawing of his face, shared by
 * the badge, the full figure, the splash and the app icon.
 */
export default function PilotHead({ mood = 'greeting', small = false, look }: Props) {
  const line = small ? 4 : 3.5;
  const lensR = small ? 14 : 13;
  const eyeY = LENS_Y + (mood === 'empty' ? 4 : 0);

  return (
    <G strokeLinejoin="round" strokeLinecap="round">
      <Circle cx={50} cy={61} r={34} fill={m.face} stroke={m.outline} strokeWidth={line} />
      {!small && (
        <>
          <Circle cx={28.5} cy={80} r={4} fill={m.cheek} opacity={0.7} />
          <Circle cx={71.5} cy={80} r={4} fill={m.cheek} opacity={0.7} />
        </>
      )}

      {/* Goggles. They slip when something goes wrong. */}
      <G transform={mood === 'error' ? 'rotate(-13 50 67)' : undefined}>
        <Line x1={16} y1={64} x2={84} y2={64} stroke={m.lensFrame} strokeWidth={line + 2} />
        {LENS_X.map((x) => (
          <Circle key={x} cx={x} cy={LENS_Y} r={lensR} fill={m.lens} stroke={m.lensFrame} strokeWidth={small ? 4 : 4.5} />
        ))}
        {mood === 'success' ? (
          LENS_X.map((x) => (
            <Path key={x} d={`M${x - 6} 69 Q${x} 60 ${x + 6} 69`} stroke={m.eye} strokeWidth={line} fill="none" />
          ))
        ) : (
          <Eyes y={eyeY} r={small ? 6 : 5} glint={!small} look={look} />
        )}
      </G>

      {!small && <Circle cx={50} cy={75.5} r={3} fill={m.nose} />}
      <Path
        d={MOUTH[mood]}
        stroke={m.mouth}
        strokeWidth={small ? 4.5 : 3}
        fill={mood === 'success' ? m.mouth : 'none'}
      />

      {/* Cap: wide crown, coral band, short visor */}
      <Path
        d="M18 41 C5 32 9 20 24 15 C40 8 60 8 76 15 C91 20 95 32 82 41 Z"
        fill={m.capCrown}
        stroke={m.outline}
        strokeWidth={line}
      />
      <Path d="M18 41 Q50 31 82 41 L81 47 Q50 37 19 47 Z" fill={m.capStripe} stroke={m.outline} strokeWidth={line} />
      <Path d="M19 47 Q50 38 81 47 Q50 47 19 47 Z" fill={m.capBrim} stroke={m.outline} strokeWidth={line} />
      {!small && (
        <Path
          d="M50 14 L52.6 19.4 L58.6 20.2 L54.2 24.3 L55.3 30.2 L50 27.3 L44.7 30.2 L45.8 24.3 L41.4 20.2 L47.4 19.4 Z"
          fill={m.capBadge}
        />
      )}
    </G>
  );
}

function Eyes({ y, r, glint, look }: { y: number; r: number; glint: boolean; look?: SharedValue<number> }) {
  const animatedProps = useAnimatedProps(() => ({ x: look ? look.value : 0 }));
  const eyes = LENS_X.map((x) => (
    <G key={x}>
      <Circle cx={x} cy={y} r={r} fill={m.eye} />
      {glint && <Circle cx={x + 1.8} cy={y - 1.8} r={1.6} fill={m.lens} />}
    </G>
  ));
  // Only the loading pilot pays for an animated node.
  return look ? <AnimatedG animatedProps={animatedProps}>{eyes}</AnimatedG> : <>{eyes}</>;
}
