import React, { useCallback, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Calendar, ChevronRight, KeyRound, Luggage, MailWarning, Plus, Users } from 'lucide-react-native';
import type { RootStackParamList } from '../../navigation/types';
import { useSession } from '../../context/SessionContext';
import { ApiError, invitesApi, MyInvite, tripsApi, Trip } from '../../services/api';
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
  const [invites, setInvites] = useState<MyInvite[]>([]);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [busyInvite, setBusyInvite] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadTrips = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setLoading(true);
    setError('');
    try {
      // Invites are a bonus on this screen: if they fail, still show the trips.
      // Until the email is verified the backend withholds them (EMAIL_NOT_VERIFIED).
      let unverified = false;
      const [tripList, inviteList] = await Promise.all([
        tripsApi.list(token),
        invitesApi.mine(token).catch((e) => {
          unverified = e instanceof ApiError && e.code === 'EMAIL_NOT_VERIFIED';
          return [] as MyInvite[];
        }),
      ]);
      setTrips(tripList);
      setInvites(inviteList);
      setNeedsVerification(unverified);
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
  const goJoin = () => navigation.navigate('JoinTrip');

  const respond = async (invite: MyInvite, accept: boolean) => {
    setBusyInvite(invite.id);
    try {
      if (accept) {
        const { tripId } = await invitesApi.accept(token, invite.id);
        setInvites((prev) => prev.filter((i) => i.id !== invite.id));
        navigation.navigate('TripDetail', { tripId });
      } else {
        await invitesApi.decline(token, invite.id);
        setInvites((prev) => prev.filter((i) => i.id !== invite.id));
      }
    } catch (e: any) {
      Alert.alert(t('home.inviteError'), e.message ?? t('errors.unknown'));
      loadTrips({ silent: true });
    } finally {
      setBusyInvite(null);
    }
  };

  const invitesBlock = invites.length > 0 ? (
    <View style={styles.invites}>
      <Text style={styles.sectionTitle} accessibilityRole="header">{t('home.invitesTitle')}</Text>
      {invites.map((invite) => {
        const from = t('home.inviteFrom', { name: invite.invitedBy.name });
        const dates = formatDateRange(invite.trip.startDate, invite.trip.endDate);
        return (
          <Card key={invite.id} style={styles.inviteCard}>
            <View accessible accessibilityLabel={`${from} ${invite.trip.name}, ${dates}`}>
              <Text style={styles.inviteFrom}>{from}</Text>
              <Text style={styles.cardTitle}>{invite.trip.name}</Text>
              <View style={styles.meta}>
                <Calendar color={color.ink2} size={18} strokeWidth={layout.iconStroke} />
                <Text style={styles.metaText}>{dates}</Text>
              </View>
            </View>
            <View style={styles.inviteActions}>
              <Button
                label={t('home.decline')}
                onPress={() => respond(invite, false)}
                variant="text"
                fullWidth={false}
                disabled={busyInvite !== null}
              />
              <Button
                label={t('home.accept')}
                onPress={() => respond(invite, true)}
                fullWidth={false}
                loading={busyInvite === invite.id}
                disabled={busyInvite !== null}
              />
            </View>
          </Card>
        );
      })}
    </View>
  ) : null;

  const verifyCard = needsVerification ? (
    <Card style={styles.verifyCard}>
      <View style={styles.verifyRow}>
        <MailWarning color={color.accentInk} size={layout.iconSize} strokeWidth={layout.iconStroke} />
        <View style={styles.cardText}>
          <Text style={styles.cardTitle}>{t('home.verifyTitle')}</Text>
          <Text style={styles.metaText}>{t('home.verifySubtitle')}</Text>
        </View>
      </View>
      <Button
        label={t('home.verifyAction')}
        onPress={() => navigation.navigate('VerifyEmail')}
        variant="secondary"
        style={styles.verifyButton}
      />
    </Card>
  ) : null;

  const listHeader = verifyCard || invitesBlock ? <>{verifyCard}{invitesBlock}</> : null;

  const joinButton = <Button label={t('home.joinWithCode')} onPress={goJoin} icon={KeyRound} variant="text" />;

  let body: React.ReactNode;
  if (loading) {
    body = <LoadingState />;
  } else if (error) {
    body = <ErrorState message={error} onRetry={() => loadTrips()} />;
  } else if (trips.length === 0) {
    body = (
      <>
        {listHeader ? <View style={styles.listContent}>{listHeader}</View> : null}
        <EmptyState
          icon={Luggage}
          title={t('home.emptyTitle')}
          subtitle={t('home.emptySubtitle')}
          action={(
            <View style={styles.emptyActions}>
              <Button label={t('home.createTrip')} onPress={goCreate} icon={Plus} />
              {joinButton}
            </View>
          )}
        />
      </>
    );
  } else {
    body = (
      <FlatList
        data={trips}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.primary} />}
        ListHeaderComponent={listHeader}
        ListFooterComponent={(
          <View style={styles.footer}>
            <Button label={t('home.newTrip')} onPress={goCreate} icon={Plus} variant="ghost" />
            {joinButton}
          </View>
        )}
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
  footer: { gap: space.xs },
  emptyActions: { gap: space.xs, alignSelf: 'stretch' },
  invites: { marginBottom: space.lg },
  sectionTitle: { ...type.h2, color: color.ink, marginBottom: space.sm },
  inviteCard: { borderColor: color.primary, backgroundColor: color.primaryTint },
  inviteFrom: { ...type.caption, color: color.ink2, marginBottom: space.xxs },
  verifyCard: { borderColor: color.accentInk, backgroundColor: color.accentTint, marginBottom: space.lg },
  verifyRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  verifyButton: { marginTop: space.md },
  inviteActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.xs, marginTop: space.md },
});
