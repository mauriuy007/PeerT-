import React, { useState } from 'react';
import {
  KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useHeaderHeight } from '@react-navigation/elements';
import { useTranslation } from 'react-i18next';
import { Check, Plus, Sparkles } from 'lucide-react-native';
import type { RootStackParamList } from '../../navigation/types';
import { useSession } from '../../context/SessionContext';
import {
  Recommendation, RecommendationsResult, TripBudget, TripInterest,
  TRIP_BUDGETS, TRIP_INTERESTS, recommendationsApi,
} from '../../services/api';
import { aiErrorMessage } from '../../services/aiErrors';
import { addDestinationToTrip } from '../../services/tripDestinations';
import { color, layout, radius, space, type } from '../../theme/tokens';
import Button from '../ui/Button';
import { FormError } from '../ui/States';
import TextField from '../ui/TextField';
import AiConsentGate from './AiConsentGate';
import PilotMessage from './PilotMessage';

type Props = NativeStackScreenProps<RootStackParamList, 'Recommendations'>;

export default function RecommendationsScreen({ route }: Props) {
  return (
    <AiConsentGate>
      <Recommendations tripId={route.params.tripId} />
    </AiConsentGate>
  );
}

function Recommendations({ tripId }: { tripId: number }) {
  const { t, i18n } = useTranslation();
  const { token } = useSession();
  const headerHeight = useHeaderHeight();
  const [interests, setInterests] = useState<TripInterest[]>([]);
  const [budget, setBudget] = useState<TripBudget>('mid');
  const [origin, setOrigin] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<RecommendationsResult | null>(null);

  const toggleInterest = (interest: TripInterest) =>
    setInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest],
    );

  const ask = async () => {
    setLoading(true);
    setError('');
    try {
      setResult(await recommendationsApi.create(token, tripId, {
        interests, budget, origin, note, language: i18n.language === 'es' ? 'es' : 'en',
      }));
    } catch (e) {
      setError(aiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={headerHeight}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {loading ? (
            <PilotMessage busy text={t('pilot.thinking')} />
          ) : result ? (
            <>
              <PilotMessage text={result.pilotMessage} />
              {result.recommendations.map((item) => (
                <RecommendationCard key={`${item.city}-${item.countryCode}`} item={item} tripId={tripId} />
              ))}
              <Text style={styles.caption}>{t('pilot.disclaimer')}</Text>
              <Button variant="ghost" label={t('pilot.changePreferences')} onPress={() => setResult(null)} />
            </>
          ) : (
            <>
              <PilotMessage text={t('pilot.intro')} />

              <Text style={styles.label}>{t('pilot.interests')}</Text>
              <View style={styles.chips}>
                {TRIP_INTERESTS.map((interest) => (
                  <Chip
                    key={interest}
                    role="checkbox"
                    label={t(`pilot.interest.${interest}`)}
                    selected={interests.includes(interest)}
                    onPress={() => toggleInterest(interest)}
                  />
                ))}
              </View>

              <Text style={styles.label}>{t('pilot.budget')}</Text>
              <View style={styles.chips}>
                {TRIP_BUDGETS.map((option) => (
                  <Chip
                    key={option}
                    role="radio"
                    label={t(`pilot.budgetOption.${option}`)}
                    selected={budget === option}
                    onPress={() => setBudget(option)}
                  />
                ))}
              </View>

              <View>
                <TextField
                  label={t('pilot.origin')}
                  value={origin}
                  onChangeText={setOrigin}
                  maxLength={100}
                  placeholder={t('pilot.originPlaceholder')}
                />
                <TextField
                  label={t('pilot.note')}
                  style={styles.multiline}
                  value={note}
                  onChangeText={setNote}
                  maxLength={300}
                  multiline
                  placeholder={t('pilot.notePlaceholder')}
                />
                <FormError message={error} />
                <Button label={t('pilot.ask')} onPress={ask} icon={Sparkles} />
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

type ChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  role: 'checkbox' | 'radio';
};

function Chip({ label, selected, onPress, role }: ChipProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.chip, pressed && styles.chipPressed, selected && styles.chipSelected]}
      onPress={onPress}
      accessibilityRole={role}
      accessibilityLabel={label}
      aria-checked={selected}
    >
      {selected ? <Check color={color.onAction} size={18} strokeWidth={layout.iconStroke} /> : null}
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

function RecommendationCard({ item, tripId }: { item: Recommendation; tripId: number }) {
  const { t } = useTranslation();
  const { token } = useSession();
  const [state, setState] = useState<'idle' | 'adding' | 'added'>('idle');
  const [error, setError] = useState('');

  const add = async () => {
    setState('adding');
    setError('');
    try {
      const { city, country, countryCode, latitude, longitude, timezone } = item;
      await addDestinationToTrip(token, tripId, { city, country, countryCode, latitude, longitude, timezone });
      setState('added');
    } catch (e: any) {
      setState('idle');
      setError(e.message ?? t('errors.unknown'));
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{item.city}, {item.country}</Text>
      <Text style={styles.bestFor}>{item.bestFor}</Text>
      <Text style={styles.cardBody}>{item.reason}</Text>
      <Text style={styles.caption}>{t('pilot.tradeoff', { text: item.tradeoff })}</Text>
      <FormError message={error} />
      <Button
        label={state === 'added' ? t('pilot.added') : t('pilot.add')}
        icon={state === 'added' ? Check : Plus}
        onPress={add}
        loading={state === 'adding'}
        disabled={state === 'added'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.surface },
  content: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: space.lg,
    paddingBottom: space.xxxl,
    gap: space.sm,
  },
  label: { ...type.label, color: color.ink, marginTop: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginBottom: space.xs },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xxs,
    minHeight: layout.minTouchTarget,
    paddingHorizontal: space.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: color.controlBorder,
    backgroundColor: color.card,
  },
  chipPressed: { backgroundColor: color.panel },
  chipSelected: { borderColor: color.action, backgroundColor: color.action },
  chipText: { ...type.body, color: color.ink },
  chipTextSelected: { ...type.bodyStrong, color: color.onAction },
  multiline: { minHeight: layout.controlHeight * 2, textAlignVertical: 'top' },
  card: {
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.md,
    padding: space.md,
    gap: space.xs,
  },
  cardTitle: { ...type.h2, color: color.ink },
  bestFor: { ...type.bodyStrong, color: color.ink },
  cardBody: { ...type.body, color: color.ink },
  caption: { ...type.caption, color: color.ink2 },
});
