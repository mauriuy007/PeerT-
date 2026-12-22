import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { MailCheck } from 'lucide-react-native';
import type { RootStackParamList } from '../../navigation/types';
import { useSession } from '../../context/SessionContext';
import { accountApi, ApiError } from '../../services/api';
import { emailLanguage } from '../../i18n';
import Screen from '../ui/Screen';
import Button from '../ui/Button';
import TextField from '../ui/TextField';
import { FormError, LoadingState } from '../ui/States';
import { color, layout, space, type } from '../../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'VerifyEmail'>;

const CODE_LENGTH = 6;

/**
 * Enter the 6-digit code emailed to the account. Opens by itself after sign-up
 * (the code was already sent) and from Home's "verify your email" card (sends
 * one on arrival). Never blocks the app: "Later" just goes back.
 */
export default function VerifyEmailScreen({ route, navigation }: Props) {
  const { t } = useTranslation();
  const { token } = useSession();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const submitted = useRef('');

  // Tick the resend countdown down to zero.
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const send = useCallback(async () => {
    setError('');
    setNotice('');
    try {
      const sent = await accountApi.sendVerificationCode(token, emailLanguage());
      setEmail(sent.email);
      setCooldown(sent.resendAfterSeconds);
      setNotice(sent.emailStatus === 'SENT' ? t('verifyEmail.sent') : t('verifyEmail.sendFailed'));
    } catch (e: any) {
      if (e instanceof ApiError && e.code === 'VERIFICATION_COOLDOWN') {
        // A code went out moments ago (e.g. at sign-up): just wait it out.
        setCooldown(Number(e.body.retryAfterSeconds) || 60);
      } else if (e instanceof ApiError && e.code === 'EMAIL_ALREADY_VERIFIED') {
        setVerified(true);
      } else if (e instanceof ApiError && e.status === 429) {
        setError(t('verifyEmail.tooManyRequests'));
      } else {
        setError(e.message ?? t('errors.unknown'));
      }
    }
  }, [token, t]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const me = await accountApi.me(token);
        if (cancelled) return;
        setEmail(me.email);
        if (me.emailVerified) {
          setVerified(true);
        } else if (route.params?.sent) {
          // Sign-up already emailed a code; the server enforces the same wait.
          setCooldown(60);
        } else {
          await send();
        }
      } catch (e: any) {
        if (!cancelled) setError(e.message ?? t('errors.unknown'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const confirm = async (value = code) => {
    const digits = value.replace(/\D/g, '');
    if (digits.length !== CODE_LENGTH) {
      setError(t('verifyEmail.codeIncomplete'));
      return;
    }
    submitted.current = digits;
    setError('');
    setNotice('');
    setVerifying(true);
    try {
      await accountApi.confirmVerificationCode(token, digits);
      setVerified(true);
    } catch (e: any) {
      if (e instanceof ApiError && e.code === 'INVALID_VERIFICATION_CODE') {
        const left = Number(e.body.attemptsLeft) || 0;
        setError(left > 0 ? t('verifyEmail.wrongCode', { count: left }) : t('verifyEmail.expired'));
      } else if (e instanceof ApiError && e.code === 'VERIFICATION_CODE_EXPIRED') {
        setError(t('verifyEmail.expired'));
      } else if (e instanceof ApiError && e.status === 429) {
        setError(t('verifyEmail.tooManyRequests'));
      } else {
        setError(e.message ?? t('errors.unknown'));
      }
    } finally {
      setVerifying(false);
    }
  };

  const onChangeCode = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, CODE_LENGTH);
    setCode(digits);
    setError('');
    // Submit as soon as the code is complete (typed, pasted or autofilled),
    // but not again for the same digits after a wrong attempt.
    if (digits.length === CODE_LENGTH && digits !== submitted.current) confirm(digits);
  };

  if (loading) return <Screen><LoadingState /></Screen>;

  if (verified) {
    return (
      <Screen form>
        <View style={styles.done}>
          <MailCheck color={color.secondaryButton} size={48} strokeWidth={layout.iconStroke} />
          <Text style={styles.title} accessibilityRole="header">{t('verifyEmail.doneTitle')}</Text>
          <Text style={[styles.subtitle, styles.center]}>{t('verifyEmail.doneSubtitle')}</Text>
        </View>
        <Button label={t('verifyEmail.continue')} onPress={() => navigation.goBack()} />
      </Screen>
    );
  }

  return (
    <Screen form>
      <Text style={styles.title} accessibilityRole="header">{t('verifyEmail.title')}</Text>
      <Text style={styles.subtitle}>
        {t('verifyEmail.subtitle')}
        {email ? <Text style={styles.email}>{` ${email}`}</Text> : null}
      </Text>

      <TextField
        label={t('verifyEmail.codeLabel')}
        placeholder="123456"
        value={code}
        onChangeText={onChangeCode}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={CODE_LENGTH}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={() => confirm()}
        style={styles.codeInput}
      />
      <FormError message={error} />
      {notice ? <Text style={styles.notice} accessibilityLiveRegion="polite">{notice}</Text> : null}

      <Button label={t('verifyEmail.submit')} onPress={() => confirm()} loading={verifying} />
      <Button
        label={cooldown > 0 ? t('verifyEmail.resendIn', { count: cooldown }) : t('verifyEmail.resend')}
        onPress={send}
        variant="text"
        disabled={cooldown > 0}
        style={styles.secondary}
      />
      <Button label={t('verifyEmail.later')} onPress={() => navigation.goBack()} variant="text" />
      <Text style={styles.why}>{t('verifyEmail.why')}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...type.display, color: color.ink, marginBottom: space.xxs },
  subtitle: { ...type.body, color: color.ink2, marginBottom: space.xl },
  email: { ...type.bodyStrong, color: color.ink },
  codeInput: { letterSpacing: 8, fontVariant: ['tabular-nums'] },
  notice: { ...type.caption, color: color.secondaryButton, marginBottom: space.sm },
  secondary: { marginTop: space.sm },
  why: { ...type.caption, color: color.ink2, marginTop: space.lg, textAlign: 'center' },
  done: { alignItems: 'center', gap: space.sm, marginTop: space.xl, marginBottom: space.xl },
  center: { textAlign: 'center' },
});
