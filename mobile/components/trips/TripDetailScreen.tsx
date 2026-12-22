import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Plus, Sparkles, Vote, X } from 'lucide-react-native';
import type { RootStackParamList } from '../../navigation/types';
import { useSession } from '../../context/SessionContext';
import { pollsApi, PollSummary, tripsApi, TripDetail, TripDestination } from '../../services/api';
import { useTripChannel } from '../../hooks/useTripChannel';
import PollRow from '../polls/PollRow';
import { isUndecided } from '../polls/pollStatus';
import Screen from '../ui/Screen';
import Button from '../ui/Button';
import BoardRow from '../ui/BoardRow';
import { confirm, notify } from '../ui/Dialog';
import { useGutter } from '../ui/useGutter';
import TripBoard from './TripBoard';
import { EmptyState, ErrorState, LoadingState } from '../ui/States';
import { color, layout, radius, space, type } from '../../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'TripDetail'>;

export default function TripDetailScreen({ route, navigation }: Props) {
  const { t } = useTranslation();
  const { tripId } = route.params;
  const { token, userId } = useSession();
  const gutter = useGutter();
  const [trip, setTrip] = useState<TripDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [polls, setPolls] = useState<PollSummary[]>([]);

  const loadPolls = useCallback(async () => {
    try {
      setPolls(await pollsApi.list(token, tripId));
    } catch {
      // The trip still works without its decisions section; the next event or visit retries.
    }
  }, [token, tripId]);

  const loadTrip = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    setError('');
    try {
      setTrip(await tripsApi.getById(token, tripId));
    } catch (e: any) {
      if (!quiet) setError(e.message ?? t('tripDetail.loadError'));
    } finally {
      setLoading(false);
    }
  }, [token, tripId, t]);

  useFocusEffect(
    useCallback(() => {
      loadTrip();
      loadPolls();
    }, [loadTrip, loadPolls]),
  );

  useTripChannel(tripId, (event) => {
    if (event.type === 'poll' || event.type === 'reconnected') loadPolls();
    if (event.type === 'reconnected' || (event.type === 'trip' && event.event === 'members-changed')) loadTrip(true);
    if ((event.type === 'unsubscribed' && event.reason === 'removed') || (event.type === 'trip' && event.event === 'deleted')) {
      navigation.popToTop();
    }
  });

  const destinations: TripDestination[] = trip?.destinations ?? [];
  const isOwner = !!trip?.participants.some((p) => p.userId === userId && p.role === 'OWNER');

  // Mirrors the backend rule: whoever proposed it, or the trip owner.
  const canRemove = (item: TripDestination) => item.addedById === userId || isOwner;

  const confirmRemove = async (item: TripDestination) => {
    const city = item.destination.city;
    if (!await confirm(t('tripDetail.removeTitle'), t('tripDetail.removeMessage', { city }), t('tripDetail.remove'))) return;
    try {
      await tripsApi.removeDestination(token, tripId, item.destinationId);
      setTrip((prev) => prev && {
        ...prev,
        destinations: prev.destinations.filter((d) => d.id !== item.id),
      });
    } catch (e: any) {
      notify(t('tripDetail.removeError'), e.message ?? t('errors.unknown'));
    }
  };

  if (loading) return <Screen><LoadingState /></Screen>;
  if (error || !trip) {
    return <Screen><ErrorState message={error || t('tripDetail.notFound')} onRetry={() => loadTrip()} /></Screen>;
  }

  const goAdd = () => navigation.navigate('AddDestination', { tripId });

  const pilotButton = (
    <Button
      label={t('pilot.open')}
      onPress={() => navigation.navigate('Recommendations', { tripId })}
      icon={Sparkles}
      variant="ghost"
    />
  );

  // The vote in progress, or else the latest decision.
  const currentPoll = polls.find((p) => isUndecided(p.status)) ?? polls[0];
  const canStartPoll = destinations.length >= 2 && !polls.some((p) => isUndecided(p.status));

  const decide = (
    <View>
      <View style={[styles.sectionHeader, gutter]}>
        <Text style={styles.sectionTitle} accessibilityRole="header">{t('tripDetail.decideTitle')}</Text>
      </View>
      {currentPoll ? (
        <PollRow poll={currentPoll} onPress={() => navigation.navigate('Poll', { tripId, pollId: currentPoll.id })} />
      ) : null}
      {canStartPoll || !currentPoll || polls.length > 1 ? (
        <View style={[styles.decideActions, gutter]}>
          {canStartPoll ? (
            <Button
              label={t('tripDetail.decideStart')}
              onPress={() => navigation.navigate('CreatePoll', { tripId })}
              icon={Vote}
              variant="secondary"
              accessibilityHint={t('tripDetail.decideStartHint')}
            />
          ) : null}
          {!currentPoll && destinations.length < 2 ? (
            <Text style={styles.sectionCount}>{t('tripDetail.decideHintNeedTwo')}</Text>
          ) : null}
          {polls.length > 1 || (polls.length === 1 && canStartPoll) ? (
            <Button label={t('tripDetail.decideAll')} onPress={() => navigation.navigate('Decisions', { tripId })} variant="text" />
          ) : null}
        </View>
      ) : null}
    </View>
  );

  const header = (
    <View>
      <TripBoard trip={trip} onPressTravellers={() => navigation.navigate('Travellers', { tripId })} />
      {decide}

      <View style={[styles.sectionHeader, gutter]}>
        <Text style={styles.sectionTitle} accessibilityRole="header">{t('tripDetail.destinations')}</Text>
        {destinations.length > 0 ? (
          <Text style={styles.sectionCount}>
            {t('tripDetail.destinationCount', { count: destinations.length })}
          </Text>
        ) : null}
      </View>
    </View>
  );

  return (
    <Screen>
      {destinations.length === 0 ? (
        <>
          {header}
          <EmptyState
            title={t('tripDetail.emptyTitle')}
            subtitle={t('tripDetail.emptySubtitle')}
            action={(
              <View style={styles.actions}>
                <Button label={t('tripDetail.addDestination')} onPress={goAdd} icon={Plus} />
                {pilotButton}
              </View>
            )}
          />
        </>
      ) : (
        <FlatList
          data={destinations}
          keyExtractor={(item) => String(item.id)}
          ListHeaderComponent={header}
          contentContainerStyle={styles.listContent}
          ListFooterComponent={
            <View style={[styles.footer, styles.actions]}>
              <Button label={t('tripDetail.addDestination')} onPress={goAdd} icon={Plus} />
              {pilotButton}
            </View>
          }
          renderItem={({ item }) => {
            const { city, country, countryCode } = item.destination;
            const addedBy = item.addedById === userId
              ? t('tripDetail.addedByYou')
              : item.addedBy
                ? t('tripDetail.addedBy', { name: item.addedBy.name })
                : t('tripDetail.addedByFormer');
            return (
              <BoardRow
                lead={(
                  <View style={styles.code} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                    <Text style={styles.codeText} allowFontScaling={false}>{countryCode.toUpperCase()}</Text>
                  </View>
                )}
                trailing={canRemove(item) ? (
                  <Pressable
                    onPress={() => confirmRemove(item)}
                    accessibilityRole="button"
                    accessibilityLabel={t('tripDetail.removeA11y', { city })}
                    hitSlop={8}
                    style={({ pressed }) => [styles.removeButton, pressed && styles.removePressed]}
                  >
                    <X color={color.ink} size={20} strokeWidth={layout.iconStroke} />
                  </Pressable>
                ) : null}
              >
                <View accessible accessibilityLabel={`${city}, ${country}. ${addedBy}`} style={styles.destText}>
                  <Text style={styles.cardTitle}>{city}</Text>
                  <Text style={styles.cardSubtitle}>{country}</Text>
                  <Text style={styles.cardSubtitle}>{addedBy}</Text>
                </View>
              </BoardRow>
            );
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: space.xs,
    paddingTop: space.xl,
    paddingBottom: space.sm,
  },
  sectionTitle: { ...type.h2, color: color.ink },
  sectionCount: { ...type.caption, color: color.ink2 },
  actions: { gap: space.sm },
  decideActions: { gap: space.xs, paddingTop: space.sm },
  listContent: { paddingBottom: space.xl },
  footer: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: space.lg,
  },
  // Country code as an airport-style sign
  code: {
    alignSelf: 'flex-start',
    minWidth: 48,
    paddingVertical: space.xs,
    borderRadius: radius.sm,
    backgroundColor: color.flap,
    alignItems: 'center',
  },
  codeText: { ...type.h3, color: color.onFlap },
  destText: { gap: space.xxs },
  cardTitle: { ...type.h3, color: color.ink },
  cardSubtitle: { ...type.caption, color: color.ink2 },
  removeButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removePressed: { backgroundColor: color.panel },
});
