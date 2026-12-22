import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react-native';
import type { RootStackParamList } from '../../navigation/types';
import { useSession } from '../../context/SessionContext';
import { ApiError, pollsApi, tripsApi, TripDestination } from '../../services/api';
import Screen from '../ui/Screen';
import Button from '../ui/Button';
import TextField from '../ui/TextField';
import { useFocusRing } from '../ui/useFocusRing';
import { ErrorState, FormError, LoadingState } from '../ui/States';
import CountryTile from './CountryTile';
import { color, focusRing, radius, space, type } from '../../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'CreatePoll'>;

/**
 * Start a vote in two taps: every destination of the trip comes pre-selected
 * and the question has a default, so "Start vote" is all it takes.
 */
export default function CreatePollScreen({ route, navigation }: Props) {
  const { t } = useTranslation();
  const { tripId } = route.params;
  const { token } = useSession();

  const [destinations, setDestinations] = useState<TripDestination[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [title, setTitle] = useState(t('polls.defaultTitle'));
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoadError('');
    try {
      const trip = await tripsApi.getById(token, tripId);
      setDestinations(trip.destinations);
      setSelected(new Set(trip.destinations.map((d) => d.destinationId)));
    } catch (e: any) {
      setLoadError(e.message ?? t('tripDetail.loadError'));
    } finally {
      setLoading(false);
    }
  }, [token, tripId, t]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (loading) return <Screen><LoadingState /></Screen>;
  if (loadError) return <Screen><ErrorState message={loadError} onRetry={load} /></Screen>;

  const toggle = (id: number) => {
    setFormError('');
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const start = async () => {
    if (selected.size < 2) {
      setFormError(t('polls.needTwo'));
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const poll = await pollsApi.create(token, tripId, title.trim() || t('polls.defaultTitle'), [...selected]);
      navigation.replace('Poll', { tripId, pollId: poll.id });
    } catch (e: any) {
      if (e instanceof ApiError && e.code === 'POLL_ALREADY_OPEN' && typeof e.body.pollId === 'number') {
        // Someone else started one meanwhile: go vote in it.
        navigation.replace('Poll', { tripId, pollId: e.body.pollId });
        return;
      }
      setFormError(e.message ?? t('polls.createError'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen form>
      <TextField
        label={t('polls.questionLabel')}
        value={title}
        onChangeText={setTitle}
        maxLength={120}
        returnKeyType="done"
      />

      <Text style={styles.label} accessibilityRole="header">{t('polls.optionsLabel')}</Text>
      <Text style={styles.hint}>{t('polls.optionsHint')}</Text>

      <View style={styles.list}>
        {destinations.map((d) => (
          <DestinationCheck
            key={d.id}
            item={d}
            checked={selected.has(d.destinationId)}
            onToggle={() => toggle(d.destinationId)}
          />
        ))}
      </View>

      <FormError message={formError} />
      <Button label={t('polls.start')} onPress={start} loading={saving} disabled={selected.size < 2} />
    </Screen>
  );
}

function DestinationCheck({ item, checked, onToggle }: { item: TripDestination; checked: boolean; onToggle: () => void }) {
  const { focused, focusProps } = useFocusRing();
  const { city, country, countryCode } = item.destination;
  return (
    <Pressable
      onPress={onToggle}
      {...focusProps}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={`${city}, ${country}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed, focused && styles.focused]}
    >
      <CountryTile code={countryCode} dimmed={!checked} />
      <View style={styles.rowText}>
        <Text style={styles.city}>{city}</Text>
        <Text style={styles.country}>{country}</Text>
      </View>
      <View style={[styles.box, checked && styles.boxOn]}>
        {checked ? <Check color={color.onAction} size={18} strokeWidth={3} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  label: { ...type.h3, color: color.ink, marginTop: space.lg },
  hint: { ...type.caption, color: color.ink2, marginBottom: space.sm },
  list: { borderTopWidth: 1, borderTopColor: color.border, marginBottom: space.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 68,
    paddingVertical: space.xs,
    paddingHorizontal: space.xs,
    backgroundColor: color.card,
    borderBottomWidth: 1,
    borderBottomColor: color.border,
  },
  pressed: { backgroundColor: color.panel },
  focused: { ...focusRing, outlineOffset: -2 },
  rowText: { flex: 1, gap: space.xxs },
  city: { ...type.bodyStrong, color: color.ink },
  country: { ...type.caption, color: color.ink2 },
  box: {
    width: 28,
    height: 28,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: color.controlBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: color.action, borderColor: color.action },
});
