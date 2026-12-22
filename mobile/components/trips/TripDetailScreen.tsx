import React, { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Calendar, ChevronRight, MapPin, Plus, Sparkles, Users, X } from 'lucide-react-native';
import type { RootStackParamList } from '../../navigation/types';
import { useSession } from '../../context/SessionContext';
import { tripsApi, TripDetail, TripDestination } from '../../services/api';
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
  const { token, userId } = useSession();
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

  const destinations: TripDestination[] = trip?.destinations ?? [];
  const isOwner = !!trip?.participants.some((p) => p.userId === userId && p.role === 'OWNER');

  // Mirrors the backend rule: whoever proposed it, or the trip owner.
  const canRemove = (item: TripDestination) => item.addedById === userId || isOwner;

  const confirmRemove = (item: TripDestination) => {
    const city = item.destination.city;
    Alert.alert(t('tripDetail.removeTitle'), t('tripDetail.removeMessage', { city }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('tripDetail.remove'),
        style: 'destructive',
        onPress: async () => {
          try {
            await tripsApi.removeDestination(token, tripId, item.destinationId);
            setTrip((prev) => prev && {
              ...prev,
              destinations: prev.destinations.filter((d) => d.id !== item.id),
            });
          } catch (e: any) {
            Alert.alert(t('tripDetail.removeError'), e.message ?? t('errors.unknown'));
          }
        },
      },
    ]);
  };

  if (loading) return <Screen><LoadingState /></Screen>;
  if (error || !trip) {
    return <Screen><ErrorState message={error || t('tripDetail.notFound')} onRetry={loadTrip} /></Screen>;
  }

  const goAdd = () => navigation.navigate('AddDestination', { tripId });

  const pilotButton = (
    <Button
      label={t('pilot.open')}
      onPress={() => navigation.navigate('Recommendations', { tripId })}
      icon={Sparkles}
      variant="text"
    />
  );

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
        <Pressable
          onPress={() => navigation.navigate('Travellers', { tripId })}
          accessibilityRole="button"
          accessibilityHint={t('travellers.headerTitle')}
          style={({ pressed }) => [styles.meta, styles.travellersLink, pressed && styles.linkPressed]}
        >
          <Users color={color.secondaryButton} size={18} strokeWidth={layout.iconStroke} />
          <Text style={[styles.metaText, styles.linkText]}>
            {t('home.participantCount', { count: trip.participants.length })}
          </Text>
          <ChevronRight color={color.secondaryButton} size={18} strokeWidth={layout.iconStroke} />
        </Pressable>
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
            action={(
              <>
                <Button label={t('tripDetail.addDestination')} onPress={goAdd} icon={Plus} />
                {pilotButton}
              </>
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
            <View style={styles.footer}>
              <Button label={t('tripDetail.addDestination')} onPress={goAdd} icon={Plus} variant="ghost" />
              {pilotButton}
            </View>
          }
          renderItem={({ item }) => {
            const { city, country } = item.destination;
            const addedBy = item.addedById === userId
              ? t('tripDetail.addedByYou')
              : item.addedBy
                ? t('tripDetail.addedBy', { name: item.addedBy.name })
                : t('tripDetail.addedByFormer');
            return (
              <Card accessibilityLabel={`${city}, ${country}. ${addedBy}`} style={styles.card}>
                <View style={styles.destRow}>
                  <View style={styles.pinChip}>
                    <MapPin color={color.primary} size={layout.iconSize} strokeWidth={layout.iconStroke} />
                  </View>
                  <View style={styles.destText}>
                    <Text style={styles.cardTitle}>{city}</Text>
                    <Text style={styles.cardSubtitle}>{country}</Text>
                    <Text style={styles.addedBy}>{addedBy}</Text>
                  </View>
                  {canRemove(item) ? (
                    <Pressable
                      onPress={() => confirmRemove(item)}
                      accessibilityRole="button"
                      accessibilityLabel={t('tripDetail.removeA11y', { city })}
                      hitSlop={8}
                      style={({ pressed }) => [styles.removeButton, pressed && styles.removePressed]}
                    >
                      <X color={color.ink2} size={20} strokeWidth={layout.iconStroke} />
                    </Pressable>
                  ) : null}
                </View>
              </Card>
            );
          }}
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
  travellersLink: {
    alignSelf: 'flex-start',
    minHeight: layout.minTouchTarget,
    paddingRight: space.xs,
    borderRadius: radius.sm,
  },
  linkPressed: { backgroundColor: color.secondaryTint },
  linkText: { color: color.secondaryButton, fontWeight: '600' },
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
  addedBy: { ...type.caption, color: color.ink2, fontStyle: 'italic' },
  removeButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removePressed: { backgroundColor: color.panel },
});
