import React, { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Plus, Sparkles, X } from 'lucide-react-native';
import type { RootStackParamList } from '../../navigation/types';
import { useSession } from '../../context/SessionContext';
import { tripsApi, TripDetail, TripDestination } from '../../services/api';
import Screen from '../ui/Screen';
import Button from '../ui/Button';
import BoardRow from '../ui/BoardRow';
import TripBoard from './TripBoard';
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
      variant="ghost"
    />
  );

  const header = (
    <View>
      <TripBoard trip={trip} onPressTravellers={() => navigation.navigate('Travellers', { tripId })} />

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
                  <View style={styles.code} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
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
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: space.xl,
    paddingBottom: space.sm,
  },
  sectionTitle: { ...type.h2, color: color.ink },
  sectionCount: { ...type.caption, color: color.ink2 },
  actions: { gap: space.sm },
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
