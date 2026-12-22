import React, { useState } from 'react';
import {
  ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle,
} from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { color, focusRing, layout, radius, space, type } from '../../theme/tokens';

type Variant = 'primary' | 'secondary' | 'ghost' | 'text';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  /** Stretch to the container width (default). Set false for inline buttons. */
  fullWidth?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

const VARIANTS: Record<Variant, { bg: string; bgPressed: string; fg: string; border?: string }> = {
  primary: { bg: color.action, bgPressed: color.actionPress, fg: color.onAction },
  secondary: { bg: color.signal, bgPressed: color.signalPress, fg: color.onSignal },
  ghost: { bg: 'transparent', bgPressed: color.panel, fg: color.ink, border: color.ink },
  text: { bg: 'transparent', bgPressed: color.panel, fg: color.ink },
};

export default function Button({
  label, onPress, variant = 'primary', icon: Icon, loading = false, disabled = false,
  fullWidth = true, accessibilityHint, style,
}: Props) {
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const v = VARIANTS[variant];
  const inactive = disabled || loading;
  // A loading button keeps its colours; a disabled one has its own readable pair.
  const filled = variant === 'primary' || variant === 'secondary';
  const fg = disabled ? color.onDisabled : v.fg;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        variant === 'text' && styles.textVariant,
        fullWidth ? styles.fullWidth : styles.inline,
        { backgroundColor: pressed || hovered ? v.bgPressed : v.bg },
        v.border ? { borderWidth: 2, borderColor: v.border } : null,
        disabled && filled && styles.disabledFill,
        disabled && !!v.border && styles.disabledBorder,
        focused && focusRing,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.content}>
          {Icon ? <Icon color={fg} size={20} strokeWidth={layout.iconStroke} /> : null}
          <Text style={[styles.label, { color: fg }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: layout.controlHeight,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textVariant: { minHeight: layout.minTouchTarget, paddingHorizontal: space.sm },
  fullWidth: { alignSelf: 'stretch' },
  inline: { alignSelf: 'flex-start' },
  disabledFill: { backgroundColor: color.disabled },
  disabledBorder: { borderColor: color.controlBorder },
  content: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexShrink: 1 },
  label: { ...type.button, textAlign: 'center', flexShrink: 1 },
});
