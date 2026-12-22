import React, { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Calendar, MapPin, Plus, Users } from 'lucide-react-native';
import type { RootStackParamList } from '../../navigation/types';
import { useSession } from '../../context/SessionContext';
import { tripsApi, TripDetail, Destination } from '../../services/api';
import { formatDateRange } from '../../i18n/format';
import Screen from '../ui/Screen';
import Button from '../ui/Button';
import Card from '../ui/Card';
import { EmptyState, ErrorState, LoadingState } from '../ui/States';
import { color, layout, radius, space, type } from '../../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'TripDetail'>;

export default function TripDetailScreen({ route, navigation }: Props) {
  const { t } = useTranslation();
  const { tripId } = route.params;
  const { token } = useSession();
  const [trip, setTrip] = useState<TripDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTrip = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setTrip(await tripsApi.getById(token, tripId));
    } catch (e: any) {
      setError(e.message ?? t('tripDetail.loadError'));
    } finally {
      setLoading(false);
    }
  }, [token, tripId, t]);

  useFocusEffect(
    useCallback(() => {
      loadTrip();
    }, [loadTrip]),
  );

  // Destination has no direct FK to Trip yet; the only persisted link is via
  // ItineraryItem (tripId + destinationId), deduped here by destination id.
  // A first-class trip↔destination relation is the next backend change.
  const destinations: Destination[] = trip
    ? Array.from(
        new Map(
          trip.itineraryItems
            .filter((item) => item.destination)
            .map((item) => [item.destination!.id, item.destination!] as const),
        ).values(),
      )
    : [];

  if (loading) return <Screen><LoadingState /></Screen>;
  if (error || !trip) {
    return <Screen><ErrorState message={error || t('tripDetail.notFound')} onRetry={loadTrip} /></Screen>;
  }

  const goAdd = () => navigation.navigate('AddDestination', { tripId });

  const header = (
    <View>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">{trip.name}</Text>
        <View style={styles.meta}>
          <Calendar color={color.ink2} size={18} strokeWidth={layout.iconStroke} />
          <Text style={styles.metaText}>
            {formatDateRange(trip.startDate, trip.endDate)}
          </Text>
        </View>
        <View style={styles.meta}>
          <Users color={color.ink2} size={18} strokeWidth={layout.iconStroke} />
          <Text style={styles.metaText}>{t('home.participantCount', { count: trip.participants.length })}</Text>
        </View>
      </View>

      <View style={styles.sectionHeader}>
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
            icon={MapPin}
            title={t('tripDetail.emptyTitle')}
            subtitle={t('tripDetail.emptySubtitle')}
            action={<Button label={t('tripDetail.addDestination')} onPress={goAdd} icon={Plus} />}
          />
        </>
      ) : (
        <FlatList
          data={destinations}
          keyExtractor={(item) => String(item.id)}
          ListHeaderComponent={header}
          contentContainerStyle={styles.listContent}
          ListFooterComponent={
            <View style={styles.footer}>
              <Button label={t('tripDetail.addDestination')} onPress={goAdd} icon={Plus} variant="ghost" />
            </View>
          }
          renderItem={({ item }) => (
            <Card accessibilityLabel={`${item.city}, ${item.country}`} style={styles.card}>
              <View style={styles.destRow}>
                <View style={styles.pinChip}>
                  <MapPin color={color.primary} size={layout.iconSize} strokeWidth={layout.iconStroke} />
                </View>
                <View style={styles.destText}>
                  <Text style={styles.cardTitle}>{item.city}</Text>
                  <Text style={styles.cardSubtitle}>{item.country}</Text>
                </View>
              </View>
            </Card>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: layout.screenPaddingH, paddingTop: space.md, gap: space.xs },
  title: { ...type.display, color: color.ink, marginBottom: space.xxs },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  metaText: { ...type.caption, color: color.ink2, flexShrink: 1 },
  sectionHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: space.xs,
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: space.xl,
    paddingBottom: space.sm,
  },
  sectionTitle: { ...type.h2, color: color.ink },
  sectionCount: { ...type.caption, color: color.ink2 },
  listContent: { paddingBottom: space.xl },
  card: { marginHorizontal: layout.screenPaddingH },
  footer: { paddingHorizontal: layout.screenPaddingH, paddingTop: space.xxs },
  destRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  pinChip: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: color.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  destText: { flex: 1, gap: space.xxs },
  cardTitle: { ...type.h3, color: color.ink },
  cardSubtitle: { ...type.caption, color: color.ink2 },
});
