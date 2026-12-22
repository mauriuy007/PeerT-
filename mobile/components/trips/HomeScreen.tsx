import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Calendar, ChevronRight, Luggage, Plus, Users } from 'lucide-react-native';
import type { RootStackParamList } from '../../navigation/types';
import { useSession } from '../../context/SessionContext';
import { tripsApi, Trip } from '../../services/api';
import { formatDateRange } from '../../i18n/format';
import Screen from '../ui/Screen';
import Button from '../ui/Button';
import Card from '../ui/Card';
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
        icon={Luggage}
        title={t('home.emptyTitle')}
        subtitle={t('home.emptySubtitle')}
        action={<Button label={t('home.createTrip')} onPress={goCreate} icon={Plus} />}
      />
    );
  } else {
    body = (
      <FlatList
        data={trips}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.primary} />}
        ListFooterComponent={<Button label={t('home.newTrip')} onPress={goCreate} icon={Plus} variant="ghost" />}
        renderItem={({ item }) => {
          const dates = formatDateRange(item.startDate, item.endDate);
          const people = t('home.participantCount', { count: item.participants.length });
          return (
            <Card
              onPress={() => navigation.navigate('TripDetail', { tripId: item.id })}
              accessibilityLabel={`${item.name}, ${dates}, ${people}`}
            >
              <View style={styles.cardRow}>
                <View style={styles.cardText}>
                  <Text style={styles.cardTitle}>{item.name}</Text>
                  <View style={styles.meta}>
                    <Calendar color={color.ink2} size={18} strokeWidth={layout.iconStroke} />
                    <Text style={styles.metaText}>{dates}</Text>
                  </View>
                  <View style={styles.meta}>
                    <Users color={color.ink2} size={18} strokeWidth={layout.iconStroke} />
                    <Text style={styles.metaText}>{people}</Text>
                  </View>
                </View>
                <ChevronRight color={color.inkMuted} size={layout.iconSize} strokeWidth={layout.iconStroke} />
              </View>
            </Card>
          );
        }}
      />
    );
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">{t('home.title')}</Text>
        <Text style={styles.subtitle}>{t('home.subtitle')}</Text>
      </View>
      {body}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: layout.screenPaddingH, paddingTop: space.md, paddingBottom: space.md },
  title: { ...type.display, color: color.ink },
  subtitle: { ...type.body, color: color.ink2, marginTop: space.xxs },
  listContent: { paddingHorizontal: layout.screenPaddingH, paddingBottom: space.xl, gap: space.xxs },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  cardText: { flex: 1, gap: space.xs },
  cardTitle: { ...type.h3, color: color.ink },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  metaText: { ...type.caption, color: color.ink2, flexShrink: 1 },
});
