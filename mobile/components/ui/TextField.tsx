import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { color, layout, radius, space, type } from '../../theme/tokens';

type Props = TextInputProps & {
  label: string;
  error?: string;
};

/** Labelled input: white field, grey outline at rest, ink outline on focus. */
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
        style={[styles.input, focused && styles.focused, !!error && styles.invalid, !!error && focused && styles.invalidFocused, style]}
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
    // A line height clips descenders in iOS single-line inputs.
    lineHeight: undefined,
    minHeight: layout.controlHeight,
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.controlBorder,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    color: color.ink,
    // Always present, only recoloured on focus: on Android, adding an outline
    // later rebuilds the background and drops the input's padding.
    outlineColor: 'transparent',
    outlineStyle: 'solid',
    outlineWidth: 1,
  },
  // The outline thickens the border without moving the text.
  focused: { borderColor: color.focus, outlineColor: color.focus },
  invalid: { borderColor: color.error },
  invalidFocused: { outlineColor: color.error },
  error: { ...type.caption, color: color.error, marginTop: space.xxs },
});

const styles = fieldStyles;
