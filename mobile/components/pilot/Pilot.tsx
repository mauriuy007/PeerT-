import React, { useEffect } from 'react';
import {
  Easing, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import PilotHead, { type PilotMood } from './PilotHead';
import { mascot as m } from '../../theme/tokens';

type Props = {
  mood: PilotMood;
  size?: number;
};

const LINE = 3.5;

/**
 * The pilot from the waist up, in one of his five moods. Decorative: the text
 * next to him carries the message, so screen readers skip him.
 */
export default function Pilot({ mood, size = 144 }: Props) {
  const reduceMotion = useReducedMotion();
  const look = useSharedValue(0);
  const searching = mood === 'loading' && !reduceMotion;

  useEffect(() => {
    if (!searching) {
      look.value = 0;
      return;
    }
    const glance = (x: number) =>
      withDelay(380, withTiming(x, { duration: 260, easing: Easing.inOut(Easing.quad) }));
    look.value = withRepeat(withSequence(glance(-5), glance(5)), -1, true);
  }, [searching, look]);

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 160 160"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <G strokeLinejoin="round" strokeLinecap="round">
        {mood === 'greeting' && <Arm d="M112 122 Q134 112 138 84" hand={[139, 76]} />}
        {mood === 'success' && <ThumbUp />}

        <Torso />

        {mood === 'error' && (
          <>
            <Arm d="M50 124 Q28 128 20 116" hand={[17, 108]} />
            <Arm d="M110 124 Q132 128 140 116" hand={[143, 108]} />
          </>
        )}
      </G>

      <G transform="translate(28 2) scale(1.04)">
        <PilotHead mood={mood} look={searching ? look : undefined} />
      </G>

      {mood === 'empty' && <OpenSuitcase />}
    </Svg>
  );
}

/** Teal uniform with shoulder tabs, seen from the waist up. */
export function Torso() {
  return (
    <G>
      <Path
        d="M42 160 L42 124 Q44 104 66 102 L94 102 Q116 104 118 124 L118 160 Z"
        fill={m.uniform}
        stroke={m.outline}
        strokeWidth={LINE}
      />
      <Path d="M68 102 L80 116 L92 102 Z" fill={m.lens} stroke={m.outline} strokeWidth={LINE} />
      <Path d="M47 113 L59 108 M113 113 L101 108" stroke={m.uniformButton} strokeWidth={4} />
      <Circle cx={80} cy={130} r={3} fill={m.uniformButton} />
      <Circle cx={80} cy={144} r={3} fill={m.uniformButton} />
    </G>
  );
}

function Arm({ d, hand }: { d: string; hand: [number, number] }) {
  return (
    <G>
      <Path d={d} stroke={m.outline} strokeWidth={21} fill="none" />
      <Path d={d} stroke={m.uniform} strokeWidth={14} fill="none" />
      <Circle cx={hand[0]} cy={hand[1]} r={10} fill={m.faceLight} stroke={m.outline} strokeWidth={LINE} />
    </G>
  );
}

function ThumbUp() {
  return (
    <G>
      <Path d="M112 124 Q128 126 134 110" stroke={m.outline} strokeWidth={21} fill="none" />
      <Path d="M112 124 Q128 126 134 110" stroke={m.uniform} strokeWidth={14} fill="none" />
      <Path
        d="M125 102 L125 84 Q130 80 132 70 Q133 63 139 65 Q144 68 141 80 L150 80 Q155 82 154 87 L151 101 Q150 104 146 104 Z"
        fill={m.faceLight}
        stroke={m.outline}
        strokeWidth={LINE}
      />
      <Path d="M144 88 H152 M143 96 H151" stroke={m.outline} strokeWidth={2.5} />
    </G>
  );
}

function OpenSuitcase() {
  return (
    <G stroke={m.outline} strokeWidth={LINE} strokeLinejoin="round">
      <Path d="M30 128 L38 112 L122 112 L130 128 Z" fill={m.suitcaseLining} />
      <Rect x={26} y={128} width={108} height={30} rx={4} fill={m.suitcase} />
      <Path d="M68 128 L68 137 L92 137 L92 128" fill={m.capBadge} />
      <Circle cx={36} cy={127} r={8} fill={m.faceLight} />
      <Circle cx={124} cy={127} r={8} fill={m.faceLight} />
    </G>
  );
}
