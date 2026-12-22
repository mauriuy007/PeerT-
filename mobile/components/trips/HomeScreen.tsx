import React, { useCallback, useState } from 'react';
import { RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Check, Plus } from 'lucide-react-native';
import type { RootStackParamList } from '../../navigation/types';
import { useSession } from '../../context/SessionContext';
import { tripsApi, Trip } from '../../services/api';
import { formatDateRange } from '../../i18n/format';
import Screen from '../ui/Screen';
import Button from '../ui/Button';
import BoardRow from '../ui/BoardRow';
import TripBoard from './TripBoard';
import { boardOrder, tripPhase } from './board';
import { EmptyState, ErrorState, LoadingState } from '../ui/States';
import { color, layout, space, type } from '../../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export default function HomeScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { token } = useSession();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadTrips = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setLoading(true);
    setError('');
    try {
      setTrips(await tripsApi.list(token));
    } catch (e: any) {
      setError(e.message ?? t('home.loadError'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, t]);

  useFocusEffect(
    useCallback(() => {
      loadTrips({ silent: trips.length > 0 });
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loadTrips]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadTrips({ silent: true });
  };

  const goCreate = () => navigation.navigate('CreateTrip');

  let body: React.ReactNode;
  if (loading) {
    body = <LoadingState />;
  } else if (error) {
    body = <ErrorState message={error} onRetry={() => loadTrips()} />;
  } else if (trips.length === 0) {
    body = (
      <EmptyState
        title={t('home.emptyTitle')}
        subtitle={t('home.emptySubtitle')}
        action={<Button label={t('home.createTrip')} onPress={goCreate} icon={Plus} />}
      />
    );
  } else {
    const { ahead, past } = boardOrder(trips);
    const [next, ...later] = ahead;
    const open = (trip: Trip) => navigation.navigate('TripDetail', { tripId: trip.id });
    const sections = [
      { key: 'later', title: '', data: later },
      { key: 'past', title: t('home.past'), data: past },
    ].filter((section) => section.data.length > 0);

    body = (
      <SectionList
        sections={sections}
        keyExtractor={(item) => String(item.id)}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.ink} />}
        ListHeaderComponent={next ? (
          <TripBoard trip={next} onPress={() => open(next)} />
        ) : (
          <View style={styles.header}>
            <Text style={styles.title} accessibilityRole="header">{t('home.noUpcoming')}</Text>
          </View>
        )}
        ListFooterComponent={
          <View style={styles.footer}>
            <Button label={t('home.newTrip')} onPress={goCreate} icon={Plus} />
          </View>
        }
        renderSectionHeader={({ section }) => (
          section.title
            ? <Text style={styles.sectionTitle} accessibilityRole="header">{section.title}</Text>
            : null
        )}
        renderItem={({ item }) => <TripRow trip={item} onPress={() => open(item)} />}
      />
    );
  }

  return <Screen>{body}</Screen>;
}

function TripRow({ trip, onPress }: { trip: Trip; onPress: () => void }) {
  const { t } = useTranslation();
  const phase = tripPhase(trip);
  const dates = formatDateRange(trip.startDate, trip.endDate);
  const people = t('home.participantCount', { count: trip.participants.length });
  const days = phase.kind === 'upcoming' ? phase.days : null;
  const status = phase.kind === 'upcoming'
    ? t('home.daysToGo', { count: phase.days })
    : phase.kind === 'ongoing' ? t('home.ongoing') : '';

  return (
    <BoardRow
      onPress={onPress}
      accessibilityLabel={[trip.name, status, dates, people].filter(Boolean).join(', ')}
      lead={days !== null ? (
        <>
          <Text style={styles.days} numberOfLines={1} adjustsFontSizeToFit>{days}</Text>
          <Text style={styles.daysUnit} numberOfLines={1} adjustsFontSizeToFit>{t('home.dayUnit', { count: days })}</Text>
        </>
      ) : <Check color={color.ink2} size={layout.iconSize} strokeWidth={layout.iconStroke} />}
    >
      <Text style={styles.rowTitle}>{trip.name}</Text>
      {phase.kind === 'ongoing' ? <Text style={styles.ongoing}>{status}</Text> : null}
      <Text style={styles.rowMeta}>{dates}</Text>
      <Text style={styles.rowMeta}>{people}</Text>
    </BoardRow>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: color.signal, paddingHorizontal: layout.screenPaddingH, paddingTop: space.xs, paddingBottom: space.xl },
  title: { ...type.display, color: color.onSignal },
  listContent: { paddingBottom: space.xl },
  footer: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: space.lg,
  },
  sectionTitle: {
    ...type.h2,
    color: color.ink,
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: space.xl,
    paddingBottom: space.sm,
  },
  days: { ...type.count, color: color.ink },
  daysUnit: { ...type.caption, color: color.ink2 },
  rowTitle: { ...type.h3, color: color.ink },
  ongoing: { ...type.bodyStrong, color: color.successInk },
  rowMeta: { ...type.caption, color: color.ink2 },
});
