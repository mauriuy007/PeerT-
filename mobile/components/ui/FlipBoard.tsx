import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming,
} from 'react-native-reanimated';
import { color, motion, radius, space, type } from '../../theme/tokens';

type Props = {
  /** Digits or letters; each one gets its own tile. */
  value: string;
  size?: 'lg' | 'md';
};

const DIGITS = '0123456789';
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const TURNS = 4;

/** Characters a flap shows on its way to `target`, ending on it. */
function reel(target: string): string[] {
  const set = DIGITS.includes(target) ? DIGITS : target === target.toLowerCase() ? LETTERS.toLowerCase() : LETTERS;
  const end = set.indexOf(target);
  if (end < 0) return [target];
  return Array.from({ length: TURNS + 1 }, (_, i) => set[(end - TURNS + i + set.length) % set.length]);
}

/**
 * Split-flap tiles that turn into place when they appear or change. Purely
 * visual: the parent owns the accessible label.
 */
export default function FlipBoard({ value, size = 'lg' }: Props) {
  return (
    <View style={styles.board} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from(value).map((char, i) => <Flap key={i} char={char} index={i} size={size} />)}
    </View>
  );
}

function Flap({ char, index, size }: { char: string; index: number; size: 'lg' | 'md' }) {
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(char);
  const turn = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      setShown(char);
      return;
    }
    const steps = reel(char);
    let i = 0;
    setShown(steps[0]);
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      i += 1;
      if (i >= steps.length) return;
      setShown(steps[i]);
      turn.value = 0;
      turn.value = withTiming(1, { duration: motion.flap, easing: Easing.out(Easing.quad) });
      timer = setTimeout(next, motion.flap);
    };
    // Tiles settle left to right, like a real board.
    timer = setTimeout(next, motion.flap * (1 + index * 2));
    return () => clearTimeout(timer);
  }, [char, index, reduceMotion, turn]);

  const textStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: 0.2 + 0.8 * turn.value }] }));

  return (
    <View style={[styles.flap, size === 'md' && styles.flapMd]}>
      <Animated.Text allowFontScaling={false} style={[styles.char, size === 'md' && styles.charMd, textStyle]}>
        {shown}
      </Animated.Text>
      <View style={styles.seam} />
    </View>
  );
}

const styles = StyleSheet.create({
  board: { flexDirection: 'row', gap: space.xxs },
  flap: {
    width: 56,
    height: 80,
    borderRadius: radius.sm,
    backgroundColor: color.flap,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  flapMd: { width: 44, height: 60 },
  char: { ...type.flap, color: color.onFlap },
  charMd: { fontSize: 42, lineHeight: 52 },
  seam: { position: 'absolute', left: 0, right: 0, top: '50%', height: 2, marginTop: -1, backgroundColor: color.flapSeam },
});
