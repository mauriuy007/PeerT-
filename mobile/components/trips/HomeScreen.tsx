import React, { useCallback, useState } from 'react';
import { RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Check, KeyRound, MailWarning, Plus } from 'lucide-react-native';
import type { RootStackParamList } from '../../navigation/types';
import { useSession } from '../../context/SessionContext';
import { ApiError, invitesApi, MyInvite, tripsApi, Trip } from '../../services/api';
import { formatDateRange } from '../../i18n/format';
import Screen from '../ui/Screen';
import Button from '../ui/Button';
import BoardRow from '../ui/BoardRow';
import { notify } from '../ui/Dialog';
import { useGutter } from '../ui/useGutter';
import TripBoard from './TripBoard';
import { boardOrder, tripPhase } from './board';
import { EmptyState, ErrorState, LoadingState } from '../ui/States';
import { color, layout, space, type } from '../../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export default function HomeScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { token } = useSession();
  const gutter = useGutter();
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
      notify(t('home.inviteError'), e.message ?? t('errors.unknown'));
      loadTrips({ silent: true });
    } finally {
      setBusyInvite(null);
    }
  };

  const invitesBlock = invites.length > 0 ? (
    <View>
      <Text style={[styles.sectionTitle, gutter]} accessibilityRole="header">{t('home.invitesTitle')}</Text>
      {invites.map((invite) => {
        const from = t('home.inviteFrom', { name: invite.invitedBy.name });
        const dates = formatDateRange(invite.trip.startDate, invite.trip.endDate);
        return (
          <View key={invite.id} style={[styles.invite, gutter]}>
            <View accessible accessibilityLabel={`${from} ${invite.trip.name}, ${dates}`} style={styles.inviteText}>
              <Text style={styles.rowMeta}>{from}</Text>
              <Text style={styles.rowTitle}>{invite.trip.name}</Text>
              <Text style={styles.rowMeta}>{dates}</Text>
            </View>
            <View style={styles.inviteActions}>
              <Button
                label={t('home.accept')}
                onPress={() => respond(invite, true)}
                fullWidth={false}
                loading={busyInvite === invite.id}
                disabled={busyInvite !== null}
              />
              <Button
                label={t('home.decline')}
                onPress={() => respond(invite, false)}
                variant="ghost"
                fullWidth={false}
                disabled={busyInvite !== null}
              />
            </View>
          </View>
        );
      })}
    </View>
  ) : null;

  // Until the email is verified the backend withholds invites: offer it here.
  const verifyBlock = needsVerification ? (
    <View style={styles.verify}>
      <View style={styles.verifyRow}>
        <MailWarning color={color.accentInk} size={layout.iconSize} strokeWidth={layout.iconStroke} />
        <View style={styles.verifyText}>
          <Text style={styles.rowTitle}>{t('home.verifyTitle')}</Text>
          <Text style={styles.rowMeta}>{t('home.verifySubtitle')}</Text>
        </View>
      </View>
      <Button
        label={t('home.verifyAction')}
        onPress={() => navigation.navigate('VerifyEmail')}
        fullWidth={false}
      />
    </View>
  ) : null;

  const joinButton = <Button label={t('home.joinWithCode')} onPress={goJoin} icon={KeyRound} variant="ghost" />;

  let body: React.ReactNode;
  if (loading) {
    body = <LoadingState />;
  } else if (error) {
    body = <ErrorState message={error} onRetry={() => loadTrips()} />;
  } else if (trips.length === 0) {
    body = (
      <>
        {verifyBlock}
        {invitesBlock}
        <EmptyState
          title={t('home.emptyTitle')}
          subtitle={t('home.emptySubtitle')}
          action={(
            <View style={styles.actions}>
              <Button label={t('home.createTrip')} onPress={goCreate} icon={Plus} />
              {joinButton}
            </View>
          )}
        />
      </>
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
        ListHeaderComponent={(
          <>
            {next ? (
              <TripBoard trip={next} onPress={() => open(next)} />
            ) : (
              <View style={[styles.header, gutter]}>
                <Text style={styles.title} accessibilityRole="header">{t('home.noUpcoming')}</Text>
              </View>
            )}
            {verifyBlock}
            {invitesBlock}
          </>
        )}
        ListFooterComponent={
          <View style={[styles.footer, styles.actions]}>
            <Button label={t('home.newTrip')} onPress={goCreate} icon={Plus} />
            {joinButton}
          </View>
        }
        renderSectionHeader={({ section }) => (
          section.title
            ? <Text style={[styles.sectionTitle, gutter]} accessibilityRole="header">{section.title}</Text>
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
  header: { backgroundColor: color.signal, paddingTop: space.xs, paddingBottom: space.xl },
  title: { ...type.display, color: color.onSignal },
  listContent: { paddingBottom: space.xl },
  footer: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: space.lg,
  },
  actions: { gap: space.sm },
  invite: {
    gap: space.md,
    paddingVertical: space.md,
    backgroundColor: color.accentTint,
    borderBottomWidth: 1,
    borderBottomColor: color.border,
  },
  inviteText: { gap: space.xxs },
  verify: {
    gap: space.md,
    paddingHorizontal: layout.screenPaddingH,
    paddingVertical: space.md,
    backgroundColor: color.card,
    borderBottomWidth: 1,
    borderBottomColor: color.border,
  },
  verifyRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  verifyText: { flex: 1, gap: space.xxs },
  inviteActions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  sectionTitle: {
    ...type.h2,
    color: color.ink,
    paddingTop: space.xl,
    paddingBottom: space.sm,
  },
  days: { ...type.count, color: color.ink },
  daysUnit: { ...type.caption, color: color.ink2 },
  rowTitle: { ...type.h3, color: color.ink },
  ongoing: { ...type.bodyStrong, color: color.successInk },
  rowMeta: { ...type.caption, color: color.ink2 },
});
