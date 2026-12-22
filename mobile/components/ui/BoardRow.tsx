import React from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { color, focusRing, layout, space } from '../../theme/tokens';
import { useFocusRing } from './useFocusRing';
import { useGutter } from './useGutter';

type Props = {
  children: React.ReactNode;
  /** Set inside an already centred column, where the row must not add its own margins. */
  inset?: boolean;
  /** Fixed left column, so every row's text starts on the same edge. */
  lead?: React.ReactNode;
  trailing?: React.ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/** One line of the board: edge to edge, split by a divider, no box around it. */
export default function BoardRow({ children, lead, trailing, onPress, accessibilityLabel, inset = false, style }: Props) {
  const { focused, focusProps } = useFocusRing();
  const gutter = useGutter();
  const padding = inset ? styles.inset : gutter;
  const content = (
    <>
      {lead ? <View style={styles.lead}>{lead}</View> : null}
      <View style={styles.body}>{children}</View>
      {trailing}
    </>
  );

  if (!onPress) return <View style={[styles.row, padding, style]}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      {...focusProps}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.row, padding, pressed && styles.pressed, focused && styles.focused, style]}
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
    paddingVertical: space.sm,
    backgroundColor: color.card,
    borderBottomWidth: 1,
    borderBottomColor: color.border,
  },
  inset: { paddingHorizontal: layout.screenPaddingH },
  pressed: { backgroundColor: color.panel },
  // Inside the row: neighbours would cover a ring drawn outside it.
  focused: { ...focusRing, outlineOffset: -2 },
  lead: { width: layout.leadWidth },
  body: { flex: 1, gap: space.xxs },
});
