import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { color, radius, space, type } from '../../theme/tokens';

/** Country code as an airport-style sign. Decorative: the row's label names the place. */
export default function CountryTile({ code, dimmed = false }: { code: string; dimmed?: boolean }) {
  return (
    <View
      style={[styles.tile, dimmed && styles.dimmed]}
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Text style={[styles.text, dimmed && styles.dimmedText]} allowFontScaling={false}>{code.toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignSelf: 'flex-start',
    minWidth: 48,
    paddingVertical: space.xs,
    borderRadius: radius.sm,
    backgroundColor: color.flap,
    alignItems: 'center',
  },
  text: { ...type.h3, color: color.onFlap },
  dimmed: { backgroundColor: color.panel },
  dimmedText: { color: color.ink2 },
});
