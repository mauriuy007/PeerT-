import React from 'react';
import {
  ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle,
} from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { color, layout, radius, space, type } from '../../theme/tokens';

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

// Contrast rules from the spec: Coral buttons use Ink text (white fails AA);
// filled teal buttons use the darker #007D73 with white text.
const VARIANTS: Record<Variant, { bg: string; bgPressed: string; fg: string; border?: string }> = {
  primary: { bg: color.primary, bgPressed: color.primaryPress, fg: color.ink },
  secondary: { bg: color.secondaryButton, bgPressed: color.secondaryButton, fg: color.white },
  ghost: { bg: 'transparent', bgPressed: color.secondaryTint, fg: color.secondaryButton, border: color.secondary },
  text: { bg: 'transparent', bgPressed: color.secondaryTint, fg: color.secondaryButton },
};

export default function Button({
  label, onPress, variant = 'primary', icon: Icon, loading = false, disabled = false,
  fullWidth = true, accessibilityHint, style,
}: Props) {
  const v = VARIANTS[variant];
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        variant === 'text' && styles.textVariant,
        fullWidth ? styles.fullWidth : styles.inline,
        { backgroundColor: pressed ? v.bgPressed : v.bg },
        v.border ? { borderWidth: 2, borderColor: v.border } : null,
        inactive && styles.inactive,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <View style={styles.content}>
          {Icon ? <Icon color={v.fg} size={20} strokeWidth={layout.iconStroke} /> : null}
          <Text style={[styles.label, { color: v.fg }]}>{label}</Text>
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
  inactive: { opacity: 0.6 },
  content: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexShrink: 1 },
  label: { ...type.button, textAlign: 'center', flexShrink: 1 },
});
