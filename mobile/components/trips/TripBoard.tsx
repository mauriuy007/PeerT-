import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Users } from 'lucide-react-native';
import type { Trip } from '../../services/api';
import { formatDateRange } from '../../i18n/format';
import FlipBoard from '../ui/FlipBoard';
import { useFocusRing } from '../ui/useFocusRing';
import { useGutter } from '../ui/useGutter';
import PilotBadge from '../PilotBadge';
import { tripPhase } from './board';
import { color, focusRing, layout, radius, space, type } from '../../theme/tokens';

type Props = {
  trip: Trip;
  /** Given on Home, where the band opens the trip. */
  onPress?: () => void;
  /** Given on the trip's own screen: turns the head count into a link. */
  onPressTravellers?: () => void;
};

/** Yellow band that announces one trip: how long until it leaves, what and when. */
export default function TripBoard({ trip, onPress, onPressTravellers }: Props) {
  const { t } = useTranslation();
  const gutter = useGutter();
  const band = useFocusRing();
  const link = useFocusRing();
  const phase = tripPhase(trip);
  const dates = formatDateRange(trip.startDate, trip.endDate);
  const people = t('home.participantCount', { count: trip.participants.length });

  const status = phase.kind === 'upcoming'
    ? t('home.daysToGo', { count: phase.days })
    : phase.kind === 'ongoing'
      ? `${t('home.ongoing')}. ${t('home.ongoingDay', { day: phase.day, total: phase.total })}`
      : t('home.past');

  // Inside the tappable band the count is part of its label, not a stop of its own.
  const content = (
    <>
      <View style={styles.top}>
        {phase.kind === 'upcoming' ? (
          <View style={styles.count} accessible={!onPress} accessibilityLabel={status}>
            <FlipBoard value={String(phase.days)} />
            <Text style={styles.unit}>{t('home.dayUnit', { count: phase.days })}</Text>
          </View>
        ) : phase.kind === 'ongoing' ? (
          <View style={styles.count} accessible={!onPress} accessibilityLabel={status}>
            <FlipBoard value={String(phase.day)} />
            <View style={styles.flex}>
              <Text style={styles.unit}>{t('home.ongoing')}</Text>
              <Text style={styles.meta}>{t('home.ongoingDay', { day: phase.day, total: phase.total })}</Text>
            </View>
          </View>
        ) : (
          <Text style={[styles.unit, styles.flex]}>{status}</Text>
        )}
        <PilotBadge size={76} />
      </View>
      <Text style={styles.name} accessibilityRole="header">{trip.name}</Text>
      <Text style={styles.meta}>{dates}</Text>
      {onPressTravellers ? (
        <Pressable
          onPress={onPressTravellers}
          {...link.focusProps}
          accessibilityRole="button"
          accessibilityLabel={people}
          accessibilityHint={t('travellers.headerTitle')}
          style={({ pressed }) => [styles.link, pressed && styles.pressed, link.focused && focusRing]}
        >
          <Users color={color.onSignal} size={20} strokeWidth={layout.iconStroke} />
          <Text style={styles.linkText}>{people}</Text>
          <ChevronRight color={color.onSignal} size={20} strokeWidth={layout.iconStroke} />
        </Pressable>
      ) : <Text style={styles.meta}>{people}</Text>}
    </>
  );

  if (!onPress) return <View style={[styles.band, gutter]}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      {...band.focusProps}
      accessibilityRole="button"
      accessibilityLabel={`${trip.name}, ${status}, ${dates}, ${people}`}
      style={({ pressed }) => [styles.band, gutter, pressed && styles.pressed, band.focused && styles.focused]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: color.signal,
    paddingTop: space.xs,
    paddingBottom: space.xl,
  },
  pressed: { backgroundColor: color.signalPress },
  focused: { ...focusRing, outlineOffset: -4 },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.md },
  count: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1 },
  unit: { ...type.count, color: color.onSignal, flexShrink: 1 },
  name: { ...type.display, color: color.onSignal, marginBottom: space.xxs },
  meta: { ...type.body, color: color.onSignal },
  link: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    minHeight: layout.minTouchTarget,
    borderRadius: radius.sm,
  },
  linkText: { ...type.bodyStrong, color: color.onSignal, textDecorationLine: 'underline', flexShrink: 1 },
});
