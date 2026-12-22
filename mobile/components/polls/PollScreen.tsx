import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Check, Trophy } from 'lucide-react-native';
import type { RootStackParamList } from '../../navigation/types';
import { useSession } from '../../context/SessionContext';
import { ApiError, Poll, PollOption, pollsApi } from '../../services/api';
import type { TripEvent } from '../../services/realtime';
import { useTripChannel } from '../../hooks/useTripChannel';
import { initials } from '../../utils/invites';
import Screen from '../ui/Screen';
import Button from '../ui/Button';
import { confirm, notify } from '../ui/Dialog';
import { useFocusRing } from '../ui/useFocusRing';
import { useGutter } from '../ui/useGutter';
import { ErrorState, LoadingState } from '../ui/States';
import CountryTile from './CountryTile';
import { color, focusRing, layout, radius, space, type, voteBarColor } from '../../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'Poll'>;

const TOAST_MS = 3500;
const SELECTION_EDGE = 4;
const VOTING = ['OPEN', 'RUNOFF'];
const STATUS_KEY = {
  OPEN: 'polls.statusOpen',
  RUNOFF: 'polls.statusRunoff',
  TIED: 'polls.statusTied',
  CLOSED: 'polls.statusClosed',
} as const;

/**
 * The vote itself (Notion "Democratic Decision — Voting Flow", S3 + S4).
 * Tap a destination to vote or move your vote; results appear once you have
 * voted. Other people's votes arrive live over the trip channel.
 */
export default function PollScreen({ route, navigation }: Props) {
  const { t } = useTranslation();
  const { tripId, pollId } = route.params;
  const { token, userId } = useSession();
  const gutter = useGutter();

  const [poll, setPoll] = useState<Poll | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<number | 'close' | 'cancel' | null>(null);
  const [notice, setNotice] = useState('');
  const [toast, setToast] = useState('');
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const leaving = useRef(false);

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      setPoll(await pollsApi.get(token, pollId));
      setError('');
    } catch (e: any) {
      // A background refresh that fails keeps what is on screen.
      if (!quiet) setError(e.message ?? t('polls.loadError'));
    } finally {
      setLoading(false);
    }
  }, [token, pollId, t]);

  useFocusEffect(
    useCallback(() => {
      load(true);
    }, [load]),
  );
  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const showToast = (message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(''), TOAST_MS);
  };

  const leave = (title: string, message: string, toTop: boolean) => {
    if (leaving.current) return;
    leaving.current = true;
    notify(title, message);
    if (toTop) navigation.popToTop();
    else navigation.goBack();
  };

  const { online } = useTripChannel(tripId, (event: TripEvent) => {
    if (event.type === 'poll' && event.pollId === pollId) {
      if (event.event === 'deleted') {
        leave(t('polls.deletedTitle'), t('polls.deletedMessage'), false);
        return;
      }
      load(true);
      const fromSomeoneElse = event.actor && event.actor.id !== userId;
      if (event.kind === 'vote' && fromSomeoneElse) showToast(t('polls.toastVoted', { name: event.actor!.name }));
      if (event.kind === 'runoff') showToast(t('polls.toastRunoff'));
      if (event.kind === 'tied') showToast(t('polls.toastTied'));
      if (event.kind === 'decided') showToast(t('polls.toastDecided'));
    }
    if (event.type === 'reconnected' || (event.type === 'trip' && event.event === 'members-changed')) load(true);
    if (event.type === 'unsubscribed' && event.reason === 'removed') {
      leave(t('polls.removedTitle'), t('polls.removedMessage'), true);
    }
    if (event.type === 'trip' && event.event === 'deleted') navigation.popToTop();
  });

  // Who else has the trip open; you are always there.
  const othersOnline = online.filter((id) => id !== userId).length;

  if (loading && !poll) return <Screen><LoadingState /></Screen>;
  if (error || !poll) {
    return <Screen><ErrorState message={error || t('polls.loadError')} onRetry={() => load()} /></Screen>;
  }

  const voting = VOTING.includes(poll.status);
  // The round whose results are shown: the current one, or the last one voted.
  const shown = poll.options.filter((o) => (voting ? o.active : o.inRound));
  const totalVotes = shown.reduce((sum, o) => sum + (o.votes ?? 0), 0);
  const colorIndex = (option: PollOption) => poll.options.findIndex((o) => o.id === option.id);
  const winner = poll.options.find((o) => o.id === poll.winningOptionId);

  const handleError = (e: unknown, fallback: string) => {
    if (e instanceof ApiError && e.code === 'POLL_ROUND_CHANGED') {
      setNotice(t('polls.roundChanged'));
      load(true);
      return;
    }
    if (e instanceof ApiError && e.status === 409) {
      load(true);
      return;
    }
    notify(fallback, (e as Error)?.message ?? t('errors.unknown'));
  };

  const vote = async (option: PollOption) => {
    if (busy !== null || option.id === poll.myVoteOptionId) return;
    setBusy(option.id);
    setNotice('');
    try {
      setPoll(await pollsApi.vote(token, poll.id, option.id, poll.round));
    } catch (e) {
      handleError(e, t('polls.voteError'));
    } finally {
      setBusy(null);
    }
  };

  const decide = async (option: PollOption) => {
    const city = option.destination.city;
    if (!await confirm(t('polls.chooseTitle', { city }), t('polls.chooseMessage'), t('polls.choose'))) return;
    setBusy(option.id);
    try {
      setPoll(await pollsApi.decide(token, poll.id, option.id));
    } catch (e) {
      handleError(e, t('polls.actionError'));
    } finally {
      setBusy(null);
    }
  };

  const closeNow = async () => {
    if (!await confirm(t('polls.closeTitle'), t('polls.closeMessage'), t('polls.close'))) return;
    setBusy('close');
    try {
      setPoll(await pollsApi.close(token, poll.id));
    } catch (e) {
      handleError(e, t('polls.actionError'));
    } finally {
      setBusy(null);
    }
  };

  const cancel = async () => {
    if (!await confirm(t('polls.cancelTitle'), t('polls.cancelMessage'), t('polls.cancelConfirm'))) return;
    setBusy('cancel');
    try {
      leaving.current = true;
      await pollsApi.remove(token, poll.id);
      navigation.goBack();
    } catch (e) {
      leaving.current = false;
      handleError(e, t('polls.actionError'));
    } finally {
      setBusy(null);
    }
  };

  const banner = (() => {
    if (poll.status === 'CLOSED' && winner) {
      return (
        <View style={styles.winner} accessible accessibilityRole="summary">
          <Trophy color={color.onSignal} size={28} strokeWidth={layout.iconStroke} />
          <Text style={styles.winnerTitle}>{t('polls.winner', { city: winner.destination.city })}</Text>
          <Text style={styles.winnerMeta}>
            {poll.decidedBy === 'ORGANIZER' ? t('polls.decidedByOrganizer') : t('polls.decidedByGroup')}
            {winner.votes !== undefined ? ` · ${t('polls.votes', { count: winner.votes })}` : ''}
          </Text>
        </View>
      );
    }
    if (poll.status === 'TIED') {
      return (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>
            {poll.isOrganizer ? t('polls.tiedBannerOrganizer') : t('polls.tiedBannerMember')}
          </Text>
        </View>
      );
    }
    if (poll.status === 'RUNOFF') {
      return (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>
            {t('polls.runoffBanner', { options: shown.map((o) => o.destination.city).join(', ') })}
          </Text>
        </View>
      );
    }
    return null;
  })();

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.head, gutter]}>
          <Text style={styles.title} accessibilityRole="header">{poll.title}</Text>
          <View style={styles.metaRow}>
            <Text style={styles.status}>
              {poll.round > 1 && poll.status !== 'CLOSED' ? `${t('polls.round2')} · ` : ''}
              {t(STATUS_KEY[poll.status])}
            </Text>
            {othersOnline > 0 ? (
              <View style={styles.presence} accessible accessibilityLabel={t('polls.online', { count: othersOnline })}>
                <View style={styles.dot} />
                <Text style={styles.status}>{t('polls.online', { count: othersOnline })}</Text>
              </View>
            ) : null}
          </View>
          {banner}
          {voting ? (
            <Text style={styles.hint}>{poll.myVoteOptionId ? t('polls.tapToChange') : t('polls.tapToVote')}</Text>
          ) : null}
          {notice ? <Text style={styles.notice} accessibilityLiveRegion="polite">{notice}</Text> : null}
        </View>

        <View style={styles.options} accessibilityRole={voting ? 'radiogroup' : undefined}>
          {shown.map((option) => (
            <OptionRow
              key={option.id}
              option={option}
              colorIndex={colorIndex(option)}
              totalVotes={totalVotes}
              mine={option.id === poll.myVoteOptionId}
              winner={option.id === poll.winningOptionId}
              voting={voting}
              busy={busy === option.id}
              onVote={() => vote(option)}
              onChoose={poll.status === 'TIED' && poll.isOrganizer && option.active ? () => decide(option) : undefined}
              userId={userId}
            />
          ))}
        </View>

        <View style={[styles.footer, gutter]}>
          <Text style={styles.progress} accessibilityLiveRegion="polite">
            {t('polls.progress', { voted: poll.progress.voted, total: poll.progress.total })}
          </Text>
          {poll.canManage && voting ? (
            <Button label={t('polls.close')} onPress={closeNow} variant="ghost" loading={busy === 'close'} />
          ) : null}
          {poll.canManage && poll.status !== 'CLOSED' ? (
            <Button label={t('polls.cancel')} onPress={cancel} variant="text" loading={busy === 'cancel'} />
          ) : null}
        </View>
      </ScrollView>

      {toast ? (
        <View style={styles.toast} pointerEvents="none" accessibilityLiveRegion="polite" aria-live="polite">
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}
    </Screen>
  );
}

type RowProps = {
  option: PollOption;
  colorIndex: number;
  totalVotes: number;
  mine: boolean;
  winner: boolean;
  voting: boolean;
  busy: boolean;
  onVote: () => void;
  onChoose?: () => void;
  userId: number;
};

function OptionRow({ option, colorIndex, totalVotes, mine, winner, voting, busy, onVote, onChoose, userId }: RowProps) {
  const { t } = useTranslation();
  const { paddingHorizontal = 0 } = useGutter();
  // The 4 px selection edge sits inside the gutter, so the content lines up with the title.
  const gutter = { paddingLeft: Number(paddingHorizontal) - SELECTION_EDGE, paddingRight: paddingHorizontal };
  const { focused, focusProps } = useFocusRing();
  const { city, country, countryCode } = option.destination;
  const hasResults = option.votes !== undefined;
  const percent = hasResults && totalVotes > 0 ? Math.round(((option.votes ?? 0) / totalVotes) * 100) : 0;
  const votesText = hasResults
    ? `${t('polls.votes', { count: option.votes })}, ${t('polls.percent', { percent })}`
    : '';
  const label = [
    t('polls.optionA11y', { city, country, votes: votesText }),
    mine ? t('polls.yourVote') : null,
  ].filter(Boolean).join('. ');

  const body = (
    <>
      <CountryTile code={countryCode} />
      <View style={styles.optionBody}>
        <View style={styles.optionTitleRow}>
          <Text style={styles.city}>{city}</Text>
          {mine ? <View style={styles.tag}><Text style={styles.tagText}>{t('polls.yourVote')}</Text></View> : null}
          {winner ? <Trophy color={color.ink} size={18} strokeWidth={layout.iconStroke} /> : null}
        </View>
        <Text style={styles.country}>{country}</Text>
        {hasResults ? (
          <>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${percent}%`, backgroundColor: voteBarColor(colorIndex) }]} />
            </View>
            <Text style={styles.count}>
              {t('polls.percent', { percent })} · {t('polls.votes', { count: option.votes })}
            </Text>
            {option.voters && option.voters.length > 0 ? (
              <View style={styles.voters}>
                {option.voters.map((v) => (
                  <View key={v.id} style={[styles.voter, v.id === userId && styles.voterMe]}>
                    <Text style={[styles.voterText, v.id === userId && styles.voterMeText]}>{initials(v.name, v.lastName)}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </>
        ) : null}
      </View>
    </>
  );

  if (onChoose) {
    return (
      <View style={[styles.option, gutter]}>
        <View style={styles.optionInner} accessible accessibilityLabel={label}>{body}</View>
        <Button label={t('polls.choose')} onPress={onChoose} fullWidth={false} loading={busy} />
      </View>
    );
  }

  if (!voting) {
    return (
      <View style={[styles.option, gutter, winner && styles.optionWinner]} accessible accessibilityLabel={label}>
        <View style={styles.optionInner}>{body}</View>
      </View>
    );
  }

  return (
    <Pressable
      onPress={onVote}
      {...focusProps}
      accessibilityRole="radio"
      accessibilityState={{ checked: mine, busy }}
      accessibilityLabel={label}
      accessibilityHint={mine ? undefined : t('polls.voteA11y', { city })}
      style={({ pressed }) => [
        styles.option, gutter, mine && styles.optionMine, pressed && styles.optionPressed, focused && styles.focused,
      ]}
    >
      <View style={styles.optionInner}>{body}</View>
      <View style={[styles.radio, mine && styles.radioOn]}>
        {busy ? <ActivityIndicator size="small" color={mine ? color.onAction : color.ink} />
          : mine ? <Check color={color.onAction} size={18} strokeWidth={3} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Room for the toast, so it never hides the last button for long.
  content: { paddingBottom: space.xxxl * 2 },
  head: { paddingTop: space.lg, paddingBottom: space.md, gap: space.sm },
  title: { ...type.display, color: color.ink },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.md, rowGap: space.xxs },
  status: { ...type.caption, color: color.ink2 },
  presence: { flexDirection: 'row', alignItems: 'center', gap: space.xxs },
  dot: { width: 10, height: 10, borderRadius: radius.pill, backgroundColor: color.success },
  hint: { ...type.body, color: color.ink2 },
  notice: { ...type.bodyStrong, color: color.warning },
  banner: { backgroundColor: color.accentTint, borderRadius: radius.md, padding: space.md },
  bannerText: { ...type.bodyStrong, color: color.accentInk },
  winner: {
    backgroundColor: color.signal,
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.xs,
  },
  winnerTitle: { ...type.display, color: color.onSignal },
  winnerMeta: { ...type.body, color: color.onSignal },
  options: { borderTopWidth: 1, borderTopColor: color.border },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 84,
    paddingVertical: space.md,
    backgroundColor: color.card,
    borderBottomWidth: 1,
    borderBottomColor: color.border,
    borderLeftWidth: SELECTION_EDGE,
    borderLeftColor: 'transparent',
  },
  optionInner: { flex: 1, flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  optionMine: { borderLeftColor: color.ink },
  optionWinner: { borderLeftColor: color.ink },
  optionPressed: { backgroundColor: color.panel },
  focused: { ...focusRing, outlineOffset: -2 },
  optionBody: { flex: 1, gap: space.xxs },
  optionTitleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.xs },
  city: { ...type.h3, color: color.ink },
  country: { ...type.caption, color: color.ink2 },
  tag: { backgroundColor: color.accentTint, borderRadius: radius.sm, paddingHorizontal: space.xs, paddingVertical: 2 },
  tagText: { ...type.caption, color: color.accentInk, fontWeight: '700' },
  track: { height: 10, borderRadius: radius.xs, backgroundColor: color.panel, overflow: 'hidden', marginTop: space.xxs },
  fill: { height: '100%', borderRadius: radius.xs },
  count: { ...type.label, color: color.ink },
  voters: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xxs },
  voter: {
    minWidth: 30,
    height: 30,
    paddingHorizontal: space.xxs,
    borderRadius: radius.sm,
    backgroundColor: color.flap,
    alignItems: 'center',
    justifyContent: 'center',
  },
  voterMe: { backgroundColor: color.signal },
  voterText: { ...type.caption, fontWeight: '700', color: color.onFlap },
  voterMeText: { color: color.onSignal },
  radio: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: color.controlBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { backgroundColor: color.action, borderColor: color.action },
  footer: { paddingTop: space.lg, gap: space.sm },
  progress: { ...type.bodyStrong, color: color.ink },
  toast: {
    position: 'absolute',
    left: space.lg,
    right: space.lg,
    bottom: space.xl,
    alignSelf: 'center',
    maxWidth: layout.maxContentWidth,
    backgroundColor: color.action,
    borderRadius: radius.md,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
  },
  toastText: { ...type.bodyStrong, color: color.onAction, textAlign: 'center' },
});
