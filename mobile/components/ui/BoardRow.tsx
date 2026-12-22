import React, { useState } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { color, focusRing, layout, space } from '../../theme/tokens';

type Props = {
  children: React.ReactNode;
  /** Fixed left column, so every row's text starts on the same edge. */
  lead?: React.ReactNode;
  trailing?: React.ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/** One line of the board: edge to edge, split by a divider, no box around it. */
export default function BoardRow({ children, lead, trailing, onPress, accessibilityLabel, style }: Props) {
  const [focused, setFocused] = useState(false);
  const content = (
    <>
      {lead ? <View style={styles.lead}>{lead}</View> : null}
      <View style={styles.body}>{children}</View>
      {trailing}
    </>
  );

  if (!onPress) return <View style={[styles.row, style]}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.row, pressed && styles.pressed, focused && styles.focused, style]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 76,
    paddingHorizontal: layout.screenPaddingH,
    paddingVertical: space.sm,
    backgroundColor: color.card,
    borderBottomWidth: 1,
    borderBottomColor: color.border,
  },
  pressed: { backgroundColor: color.panel },
  // Inside the row: neighbours would cover a ring drawn outside it.
  focused: { ...focusRing, outlineOffset: -2 },
  lead: { width: layout.leadWidth },
  body: { flex: 1, gap: space.xxs },
});
