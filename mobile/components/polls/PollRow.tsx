import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Vote } from 'lucide-react-native';
import type { PollSummary } from '../../services/api';
import BoardRow from '../ui/BoardRow';
import CountryTile from './CountryTile';
import { pollStatusLine } from './pollStatus';
import { color, layout, radius, space, type } from '../../theme/tokens';

/** A poll on the board: the winner's country code once decided, a ballot icon before. */
export default function PollRow({ poll, onPress }: { poll: PollSummary; onPress: () => void }) {
  const { t } = useTranslation();
  const status = pollStatusLine(t, poll);
  const waitingForMe = (poll.status === 'OPEN' || poll.status === 'RUNOFF') && !poll.iVoted;

  return (
    <BoardRow
      onPress={onPress}
      accessibilityLabel={`${poll.title}. ${status}`}
      lead={poll.winner ? <CountryTile code={poll.winner.countryCode} /> : (
        <View style={styles.icon} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Vote color={color.onFlap} size={layout.iconSize} strokeWidth={layout.iconStroke} />
        </View>
      )}
      trailing={<ChevronRight color={color.ink2} size={layout.iconSize} strokeWidth={layout.iconStroke} />}
    >
      <Text style={styles.title}>{poll.title}</Text>
      <Text style={[styles.status, waitingForMe && styles.statusAction]}>{status}</Text>
    </BoardRow>
  );
}

const styles = StyleSheet.create({
  icon: {
    alignSelf: 'flex-start',
    minWidth: 48,
    paddingVertical: space.xs,
    borderRadius: radius.sm,
    backgroundColor: color.flap,
    alignItems: 'center',
  },
  title: { ...type.h3, color: color.ink },
  status: { ...type.caption, color: color.ink2 },
  statusAction: { ...type.caption, fontWeight: '700', color: color.ink },
});
