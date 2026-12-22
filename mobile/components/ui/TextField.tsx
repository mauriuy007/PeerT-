import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { color, layout, radius, space, type } from '../../theme/tokens';

type Props = TextInputProps & {
  label: string;
  error?: string;
};

/** Labelled input: rest = panel bg + 1px border; focus = white bg + 2px teal (spec §4). */
export default function TextField({ label, error, style, onFocus, onBlur, ...rest }: Props) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={color.inkMuted}
        accessibilityLabel={label}
        {...rest}
        onFocus={(e) => { setFocused(true); onFocus?.(e); }}
        onBlur={(e) => { setFocused(false); onBlur?.(e); }}
        style={[styles.input, focused && styles.focused, !!error && styles.invalid, style]}
      />
      {error ? <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text> : null}
    </View>
  );
}

export const fieldStyles = StyleSheet.create({
  field: { marginBottom: space.md },
  label: { ...type.label, color: color.ink, marginBottom: space.xs },
  input: {
    ...type.body,
    minHeight: layout.controlHeight,
    backgroundColor: color.panel,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    color: color.ink,
  },
  focused: { backgroundColor: color.card, borderWidth: 2, borderColor: color.secondary },
  invalid: { borderColor: color.error },
  error: { ...type.caption, color: color.error, marginTop: space.xxs },
});

const styles = fieldStyles;
