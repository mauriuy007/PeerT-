import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { color } from '../../theme/tokens';

/** Peach → coral "sunset horizon" background (spec §8). Fills its parent. */
export default function SunsetGradient() {
  return (
    <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" pointerEvents="none">
      <Defs>
        <LinearGradient id="sunset" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color.gradientStart} />
          <Stop offset="1" stopColor={color.gradientEnd} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill="url(#sunset)" />
    </Svg>
  );
}
