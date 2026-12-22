import React, { useCallback, useState } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react-native';
import type { RootStackParamList } from '../../navigation/types';
import { useSession } from '../../context/SessionContext';
import { pollsApi, PollSummary } from '../../services/api';
import { useTripChannel } from '../../hooks/useTripChannel';
import Screen from '../ui/Screen';
import Button from '../ui/Button';
import { useGutter } from '../ui/useGutter';
import { EmptyState, ErrorState, LoadingState } from '../ui/States';
import PollRow from './PollRow';
import { isUndecided } from './pollStatus';
import { color, layout, space, type } from '../../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'Decisions'>;

/** Every vote of the trip: the one in progress first, then the decided ones. */
export default function DecisionsScreen({ route, navigation }: Props) {
  const { t } = useTranslation();
  const { tripId } = route.params;
  const { token } = useSession();
  const gutter = useGutter();
  const [polls, setPolls] = useState<PollSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setPolls(await pollsApi.list(token, tripId));
      setError('');
    } catch (e: any) {
      setError(e.message ?? t('polls.listLoadError'));
    } finally {
      setLoading(false);
    }
  }, [token, tripId, t]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  useTripChannel(tripId, (event) => {
    if (event.type === 'poll' || event.type === 'reconnected' || event.type === 'trip') load();
    if (event.type === 'unsubscribed' && event.reason === 'removed') navigation.popToTop();
  });

  if (loading) return <Screen><LoadingState /></Screen>;
  if (error) return <Screen><ErrorState message={error} onRetry={load} /></Screen>;

  const open = polls.filter((p) => isUndecided(p.status));
  const decided = polls.filter((p) => !isUndecided(p.status));
  const newPoll = () => navigation.navigate('CreatePoll', { tripId });
  const openPoll = (poll: PollSummary) => navigation.navigate('Poll', { tripId, pollId: poll.id });

  if (polls.length === 0) {
    return (
      <Screen>
        <EmptyState
          title={t('polls.emptyTitle')}
          subtitle={t('polls.emptySubtitle')}
          action={<Button label={t('polls.newPoll')} onPress={newPoll} icon={Plus} />}
        />
      </Screen>
    );
  }

  const sections = [
    ...(open.length ? [{ title: t('polls.openNow'), data: open }] : []),
    ...(decided.length ? [{ title: t('polls.decided'), data: decided }] : []),
  ];

  return (
    <Screen>
      <SectionList
        sections={sections}
        keyExtractor={(item) => String(item.id)}
        renderSectionHeader={({ section }) => (
          <Text style={[styles.sectionTitle, gutter]} accessibilityRole="header">{section.title}</Text>
        )}
        renderItem={({ item }) => <PollRow poll={item} onPress={() => openPoll(item)} />}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.content}
        ListFooterComponent={open.length === 0 ? (
          <View style={styles.footer}>
            <Button label={t('polls.newPoll')} onPress={newPoll} icon={Plus} />
          </View>
        ) : null}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: space.xl },
  sectionTitle: { ...type.h2, color: color.ink, paddingTop: space.xl, paddingBottom: space.sm },
  footer: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: space.lg,
  },
});
