import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import type { RootStackParamList } from '../../navigation/types';
import { useSession } from '../../context/SessionContext';
import { ApiError, invitesApi } from '../../services/api';
import { formatInviteCode, normalizeInviteCode } from '../../utils/invites';
import Screen from '../ui/Screen';
import Button from '../ui/Button';
import TextField from '../ui/TextField';
import { FormError } from '../ui/States';
import { color, space, type } from '../../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'JoinTrip'>;

/** Enter (or arrive via peert://join/<code> with) a trip code and join. */
export default function JoinTripScreen({ route, navigation }: Props) {
  const { t } = useTranslation();
  const { token } = useSession();
  const initial = route.params?.code ? formatInviteCode(normalizeInviteCode(route.params.code)) : '';
  const [code, setCode] = useState(initial);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const join = async () => {
    const normalized = normalizeInviteCode(code);
    if (!normalized) {
      setError(t('join.codeRequired'));
      return;
    }
    setError('');
    setLoading(true);
    try {
      const result = await invitesApi.join(token, normalized);
      // Replace so "back" from the trip returns Home, not to this form.
      navigation.replace('TripDetail', { tripId: result.tripId });
    } catch (e: any) {
      if (e instanceof ApiError && e.status === 404) setError(t('join.invalidCode'));
      else if (e instanceof ApiError && e.status === 429) setError(t('join.tooManyAttempts'));
      else setError(e.message ?? t('errors.unknown'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen form>
      <Text style={styles.title} accessibilityRole="header">{t('join.title')}</Text>
      <Text style={styles.subtitle}>{t('join.subtitle')}</Text>

      <TextField
        label={t('join.codeLabel')}
        placeholder={t('join.codePlaceholder')}
        value={code}
        onChangeText={(v) => { setCode(v); setError(''); }}
        autoCapitalize="characters"
        autoCorrect={false}
        autoFocus={!initial}
        returnKeyType="go"
        onSubmitEditing={join}
        style={styles.codeInput}
      />
      <FormError message={error} />

      <Button label={t('join.submit')} onPress={join} loading={loading} />
      <Button label={t('common.cancel')} onPress={() => navigation.goBack()} variant="text" style={styles.cancel} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...type.display, color: color.ink, marginBottom: space.xxs },
  subtitle: { ...type.body, color: color.ink2, marginBottom: space.xl },
  codeInput: { letterSpacing: 2 },
  cancel: { marginTop: space.sm },
});
