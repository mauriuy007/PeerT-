import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Mail, RotateCw, Send, Share2, X } from 'lucide-react-native';
import type { RootStackParamList } from '../../navigation/types';
import { useSession } from '../../context/SessionContext';
import { ApiError, invitesApi, tripsApi, TripDetail, TripInvite } from '../../services/api';
import { shareText } from '../../utils/share';
import { formatInviteCode, initials, joinLink } from '../../utils/invites';
import { EMAIL_RE } from '../auth/LoginForm';
import Screen from '../ui/Screen';
import Button from '../ui/Button';
import { confirm, notify } from '../ui/Dialog';
import TextField from '../ui/TextField';
import { ErrorState, LoadingState } from '../ui/States';
import { emailLanguage } from '../../i18n';
import { useTripChannel } from '../../hooks/useTripChannel';
import { color, layout, radius, space, type } from '../../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'Travellers'>;

/**
 * Who is in the trip, pending email invites, and the two ways to bring
 * people in: share the trip code, or invite by email (FR-PART-1/2/3).
 */
export default function TravellersScreen({ route, navigation }: Props) {
  const { t } = useTranslation();
  const { tripId } = route.params;
  const { token, userId } = useSession();

  const [trip, setTrip] = useState<TripDetail | null>(null);
  const [invites, setInvites] = useState<TripInvite[]>([]);
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState('');
  const [codeNotice, setCodeNotice] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const [detail, inviteData] = await Promise.all([
        tripsApi.getById(token, tripId),
        invitesApi.listForTrip(token, tripId),
      ]);
      setTrip(detail);
      setInvites(inviteData.invites);
      setInviteCode(inviteData.inviteCode);
    } catch (e: any) {
      setError(e.message ?? t('travellers.loadError'));
    } finally {
      setLoading(false);
    }
  }, [token, tripId, t]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const { online } = useTripChannel(tripId, (event) => {
    if (event.type === 'reconnected' || (event.type === 'trip' && event.event === 'members-changed')) load();
    if ((event.type === 'unsubscribed' && event.reason === 'removed') || (event.type === 'trip' && event.event === 'deleted')) {
      navigation.popToTop();
    }
  });

  if (loading) return <Screen><LoadingState /></Screen>;
  if (error || !trip) {
    return <Screen><ErrorState message={error || t('travellers.loadError')} onRetry={load} /></Screen>;
  }

  const isOwner = trip.participants.some((p) => p.userId === userId && p.role === 'OWNER');
  const code = formatInviteCode(inviteCode);

  const shareCode = async () => {
    setCodeNotice('');
    const result = await shareText(t('travellers.shareMessage', { trip: trip.name, code, link: joinLink(inviteCode) }));
    if (result === 'copied') setCodeNotice(t('travellers.copied'));
    if (result === 'failed') notify(t('travellers.shareError'), t('travellers.shareErrorHint'));
  };

  const resetCode = async () => {
    if (!await confirm(t('travellers.resetTitle'), t('travellers.resetMessage'), t('travellers.resetConfirm'))) return;
    try {
      setInviteCode((await invitesApi.resetCode(token, tripId)).inviteCode);
      setCodeNotice('');
    } catch (e: any) {
      notify(t('travellers.resetError'), e.message ?? t('errors.unknown'));
    }
  };

  const sendInvite = async () => {
    const address = email.trim();
    setNotice('');
    if (!EMAIL_RE.test(address)) {
      setEmailError(t('validation.emailInvalid'));
      return;
    }
    setEmailError('');
    setSending(true);
    try {
      const invite = await invitesApi.create(token, tripId, address, emailLanguage());
      setInvites((prev) => [...prev, invite]);
      setEmail('');
      setNotice(invite.emailStatus === 'SENT'
        ? t('travellers.inviteSent', { email: invite.email })
        : t('travellers.inviteCreated', { email: invite.email }));
    } catch (e: any) {
      if (e instanceof ApiError && e.status === 409) {
        setEmailError(/pending/i.test(e.message) ? t('travellers.alreadyInvited') : t('travellers.alreadyParticipant'));
      } else if (e instanceof ApiError && e.status === 429) {
        setEmailError(t('travellers.tooManyInvites'));
      } else {
        setEmailError(e.message ?? t('errors.unknown'));
      }
    } finally {
      setSending(false);
    }
  };

  const revoke = async (invite: TripInvite) => {
    try {
      await invitesApi.revoke(token, tripId, invite.id);
      setInvites((prev) => prev.filter((i) => i.id !== invite.id));
    } catch (e: any) {
      notify(t('travellers.revokeError'), e.message ?? t('errors.unknown'));
    }
  };

  const remove = async (participantUserId: number, name: string) => {
    if (!await confirm(t('travellers.removeTitle'), t('travellers.removeMessage', { name }), t('travellers.remove'))) return;
    try {
      await tripsApi.removeParticipant(token, tripId, participantUserId);
      setTrip((prev) => prev && {
        ...prev,
        participants: prev.participants.filter((p) => p.userId !== participantUserId),
      });
    } catch (e: any) {
      notify(t('travellers.removeError'), e.message ?? t('errors.unknown'));
    }
  };

  const leave = async () => {
    if (!await confirm(t('travellers.leaveTitle'), t('travellers.leaveMessage', { trip: trip.name }), t('travellers.leaveConfirm'))) return;
    try {
      await tripsApi.removeParticipant(token, tripId, userId);
      navigation.popToTop();
    } catch (e: any) {
      notify(t('travellers.leaveError'), e.message ?? t('errors.unknown'));
    }
  };

  // Owner first, then by join order.
  const participants = [...trip.participants].sort((a, b) =>
    a.role === b.role ? a.joinedAt.localeCompare(b.joinedAt) : a.role === 'OWNER' ? -1 : 1);

  return (
    <Screen form>
      <Text style={styles.title} accessibilityRole="header">{trip.name}</Text>
      <Text style={styles.subtitle}>{t('home.participantCount', { count: participants.length })}</Text>

      {participants.map((p) => {
        const name = `${p.user.name} ${p.user.lastName}`.trim();
        const isMe = p.userId === userId;
        const isOnline = online.includes(p.userId);
        const canRemove = isOwner && !isMe && p.role !== 'OWNER';
        return (
          <View key={p.id} style={styles.personRow}>
            <View style={styles.avatar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <Text style={styles.avatarText}>{initials(p.user.name, p.user.lastName)}</Text>
              {isOnline ? <View style={styles.onlineDot} /> : null}
            </View>
            {/* The label sits on the text, not the row, so the remove button stays reachable. */}
            <View
              style={styles.personText}
              accessible
              accessibilityLabel={[
                name, isMe ? t('travellers.you') : null, p.role === 'OWNER' ? t('travellers.owner') : null,
                isOnline && !isMe ? t('travellers.online') : null,
              ].filter(Boolean).join(', ')}
            >
              <Text style={styles.personName}>
                {name}{isMe ? <Text style={styles.you}>{` (${t('travellers.you')})`}</Text> : null}
              </Text>
              {p.role === 'OWNER' ? (
                <View style={styles.badge}><Text style={styles.badgeText}>{t('travellers.owner')}</Text></View>
              ) : null}
            </View>
            {canRemove ? (
              <IconButton
                label={t('travellers.removeA11y', { name })}
                onPress={() => remove(p.userId, name)}
              />
            ) : null}
          </View>
        );
      })}

      {invites.length > 0 ? (
        <>
          <Text style={styles.sectionTitle} accessibilityRole="header">{t('travellers.pendingTitle')}</Text>
          {invites.map((invite) => {
            const canRevoke = invite.invitedById === userId || isOwner;
            return (
              <View key={invite.id} style={styles.personRow}>
                <View style={[styles.avatar, styles.pendingAvatar]}>
                  <Mail color={color.ink2} size={20} strokeWidth={layout.iconStroke} />
                </View>
                <View style={styles.personText}>
                  <Text style={styles.personName} numberOfLines={1}>{invite.email}</Text>
                  {invite.invitedBy ? (
                    <Text style={styles.meta}>{t('travellers.invitedBy', { name: invite.invitedBy.name })}</Text>
                  ) : null}
                </View>
                {canRevoke ? (
                  <IconButton
                    label={t('travellers.revokeA11y', { email: invite.email })}
                    onPress={() => revoke(invite)}
                  />
                ) : null}
              </View>
            );
          })}
        </>
      ) : null}

      <Text style={styles.sectionTitle} accessibilityRole="header">{t('travellers.inviteTitle')}</Text>

      <View style={styles.codePanel}>
        <Text style={styles.codeLabel}>{t('travellers.codeLabel')}</Text>
        <Text style={styles.code} selectable accessibilityLabel={code.split('').join(' ')}>{code}</Text>
        <Text style={styles.meta}>{t('travellers.codeHint')}</Text>
        <Button label={t('travellers.shareCode')} onPress={shareCode} icon={Share2} style={styles.cardButton} />
        {codeNotice ? <Text style={styles.notice} accessibilityLiveRegion="polite">{codeNotice}</Text> : null}
        {isOwner ? (
          <Button label={t('travellers.resetCode')} onPress={resetCode} icon={RotateCw} variant="text" />
        ) : null}
      </View>

      <TextField
        label={t('travellers.emailLabel')}
        placeholder={t('travellers.emailPlaceholder')}
        value={email}
        onChangeText={(v) => { setEmail(v); setEmailError(''); }}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        returnKeyType="send"
        onSubmitEditing={sendInvite}
        error={emailError}
      />
      {notice ? <Text style={[styles.notice, styles.inviteNotice]} accessibilityLiveRegion="polite">{notice}</Text> : null}
      <Button label={t('travellers.sendInvite')} onPress={sendInvite} icon={Send} variant="secondary" loading={sending} />

      {!isOwner ? (
        <Button label={t('travellers.leave')} onPress={leave} variant="text" style={styles.leave} />
      ) : null}
    </Screen>
  );
}

function IconButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [styles.iconButton, pressed && styles.iconPressed]}
    >
      <X color={color.ink} size={20} strokeWidth={layout.iconStroke} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // The trip code, like a boarding gate sign
  codePanel: {
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.md,
    padding: space.md,
    marginBottom: space.lg,
  },
  title: { ...type.display, color: color.ink, marginBottom: space.xxs },
  subtitle: { ...type.body, color: color.ink2, marginBottom: space.lg },
  sectionTitle: { ...type.h2, color: color.ink, marginTop: space.xl, marginBottom: space.sm },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 64, paddingVertical: space.xs, borderBottomWidth: 1, borderBottomColor: color.border },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    backgroundColor: color.flap,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingAvatar: { backgroundColor: color.panel, borderWidth: 1, borderColor: color.controlBorder, borderStyle: 'dashed' },
  avatarText: { ...type.h3, color: color.onFlap },
  // Has the trip open right now
  onlineDot: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 14,
    height: 14,
    borderRadius: radius.pill,
    backgroundColor: color.success,
    borderWidth: 2,
    borderColor: color.surface,
  },
  personText: { flex: 1, gap: space.xxs, alignItems: 'flex-start' },
  personName: { ...type.bodyStrong, color: color.ink },
  you: { ...type.body, color: color.ink2 },
  meta: { ...type.caption, color: color.ink2 },
  badge: {
    backgroundColor: color.accentTint,
    borderRadius: radius.sm,
    paddingHorizontal: space.xs,
    paddingVertical: 2,
  },
  badgeText: { ...type.caption, color: color.accentInk, fontWeight: '700' },
  codeLabel: { ...type.label, color: color.ink2 },
  code: { ...type.display, color: color.ink, letterSpacing: 2, marginVertical: space.xs },
  cardButton: { marginTop: space.md },
  notice: { ...type.body, color: color.successInk, marginTop: space.sm },
  // Between field and button: below the button it falls off screen once the keyboard closes.
  inviteNotice: { marginTop: 0, marginBottom: space.md },
  leave: { marginTop: space.xl },
  iconButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPressed: { backgroundColor: color.panel },
});
