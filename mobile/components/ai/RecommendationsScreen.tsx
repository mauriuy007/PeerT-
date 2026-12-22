import React, { useState } from 'react';
import {
  KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useHeaderHeight } from '@react-navigation/elements';
import { useTranslation } from 'react-i18next';
import type { RootStackParamList } from '../../navigation/types';
import { useSession } from '../../context/SessionContext';
import {
  Recommendation, RecommendationsResult, TripBudget, TripInterest,
  TRIP_BUDGETS, TRIP_INTERESTS, recommendationsApi,
} from '../../services/api';
import { aiErrorMessage } from '../../services/aiErrors';
import { DestinationLinkError, addDestinationToTrip } from '../../services/tripDestinations';
import { color, elevation, layout, radius, space, type } from '../../theme/tokens';
import AiButton from './AiButton';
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
              <AiButton variant="ghost" label={t('pilot.changePreferences')} onPress={() => setResult(null)} />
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

              <Text style={styles.label}>{t('pilot.origin')}</Text>
              <TextInput
                style={styles.input}
                value={origin}
                onChangeText={setOrigin}
                maxLength={100}
                placeholder={t('pilot.originPlaceholder')}
                placeholderTextColor={color.inkMuted}
                accessibilityLabel={t('pilot.origin')}
              />

              <Text style={styles.label}>{t('pilot.note')}</Text>
              <TextInput
                style={[styles.input, styles.multiline]}
                value={note}
                onChangeText={setNote}
                maxLength={300}
                multiline
                placeholder={t('pilot.notePlaceholder')}
                placeholderTextColor={color.inkMuted}
                accessibilityLabel={t('pilot.note')}
              />

              {!!error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
              <AiButton label={t('pilot.ask')} onPress={ask} />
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
    <TouchableOpacity
      style={[styles.chip, selected && styles.chipSelected]}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
    >
      <Text style={styles.chipText}>{label}</Text>
    </TouchableOpacity>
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
      await addDestinationToTrip(
        token, tripId, { city, country, countryCode, latitude, longitude, timezone }, item.reason,
      );
      setState('added');
    } catch (e: any) {
      setState('idle');
      setError(e instanceof DestinationLinkError ? t('addDestination.linkError', { message: e.message }) : e.message);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{item.city}, {item.country}</Text>
      <Text style={styles.bestFor}>{item.bestFor}</Text>
      <Text style={styles.cardBody}>{item.reason}</Text>
      <Text style={styles.caption}>{t('pilot.tradeoff', { text: item.tradeoff })}</Text>
      {!!error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
      <AiButton
        label={state === 'added' ? t('pilot.added') : t('pilot.add')}
        onPress={add}
        loading={state === 'adding'}
        disabled={state === 'added'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.surface },
  content: { paddingHorizontal: layout.screenPaddingH, paddingVertical: space.lg, gap: space.sm },
  label: { ...type.label, color: color.ink, marginTop: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  chip: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: color.border,
    backgroundColor: color.card,
  },
  chipSelected: { borderColor: color.secondary, backgroundColor: color.secondaryTint },
  chipText: { ...type.body, color: color.ink },
  input: {
    ...type.body,
    lineHeight: undefined,
    minHeight: layout.controlHeight,
    color: color.ink,
    backgroundColor: color.panel,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  multiline: { minHeight: layout.controlHeight * 2, textAlignVertical: 'top' },
  card: {
    ...elevation.card,
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.xs,
  },
  cardTitle: { ...type.h3, color: color.ink },
  bestFor: { ...type.bodyStrong, color: color.secondaryButton },
  cardBody: { ...type.body, color: color.ink },
  caption: { ...type.caption, color: color.ink2 },
  error: { ...type.caption, color: color.error },
});
