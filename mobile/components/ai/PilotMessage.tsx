import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import PilotBadge from '../PilotBadge';
import { color, radius, space, type } from '../../theme/tokens';

// The badge's drawing fills under half of its box, so this renders a ~30 px head.
const AVATAR_SIZE = 72;

type Props = {
  text: string;
  /** Shows a spinner next to the text while the pilot is working. */
  busy?: boolean;
};

/** Speech bubble from the PeerT pilot. */
export default function PilotMessage({ text, busy = false }: Props) {
  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      <PilotBadge size={AVATAR_SIZE} />
      <View style={styles.bubble}>
        {busy && <ActivityIndicator color={color.primary} />}
        <Text style={styles.text}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: space.xs, marginEnd: space.xl },
  bubble: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    backgroundColor: color.panel,
    borderRadius: radius.lg,
    borderBottomStartRadius: radius.xs,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  text: { ...type.body, color: color.ink, flexShrink: 1 },
});
