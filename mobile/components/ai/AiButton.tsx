import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { color, layout, radius, space, type } from '../../theme/tokens';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'ghost';
  disabled?: boolean;
  loading?: boolean;
};

export default function AiButton({ label, onPress, variant = 'primary', disabled = false, loading = false }: Props) {
  const inactive = disabled || loading;
  return (
    <TouchableOpacity
      style={[styles.base, variant === 'primary' ? styles.primary : styles.ghost, inactive && styles.inactive]}
      onPress={onPress}
      disabled={inactive}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
    >
      {loading ? <ActivityIndicator color={color.ink} /> : <Text style={styles.label}>{label}</Text>}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: layout.controlHeight,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: color.primary },
  ghost: { borderWidth: 1, borderColor: color.secondary, backgroundColor: color.card },
  inactive: { opacity: 0.6 },
  label: { ...type.button, color: color.ink, textAlign: 'center' },
});
