import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { MapPin } from 'lucide-react-native';
import type { RootStackParamList } from '../../navigation/types';
import { useSession } from '../../context/SessionContext';
import { ApiError, destinationsApi, Destination, PlaceSuggestion, tripsApi } from '../../services/api';
import Screen from '../ui/Screen';
import Button from '../ui/Button';
import Card from '../ui/Card';
import TextField from '../ui/TextField';
import { FormError } from '../ui/States';
import ManualDestinationForm from './ManualDestinationForm';
import { color, layout, radius, space, type } from '../../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'AddDestination'>;

const MIN_QUERY = 2;
const DEBOUNCE_MS = 300;

/**
 * Places session token: groups the keystroke searches and the final pick into
 * one billed session. It only needs to be unique, not secret.
 */
function newSessionToken(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < 32; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

/**
 * Search a city (Google Places via the backend), pick it, and it is proposed
 * for this trip under the current user's name. Manual entry stays as fallback.
 */
export default function AddDestinationScreen({ route, navigation }: Props) {
  const { t, i18n } = useTranslation();
  const { tripId } = route.params;
  const { token } = useSession();
  const lang = i18n.language === 'pseudo' ? 'en' : i18n.language;

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [searchUnavailable, setSearchUnavailable] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
  const [addError, setAddError] = useState('');
  const [manual, setManual] = useState(false);
  const sessionToken = useRef(newSessionToken());

  useEffect(() => {
    const q = query.trim();
    setSearchError('');
    if (q.length < MIN_QUERY) {
      setResults([]);
      setSearching(false);
      return;
    }
    const controller = new AbortController();
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const found = await destinationsApi.search(
          token, q, { lang, sessionToken: sessionToken.current }, controller.signal,
        );
        setResults(found);
      } catch (e: any) {
        if (e?.name === 'AbortError') return;
        setResults([]);
        if (e instanceof ApiError && e.status >= 500) {
          setSearchUnavailable(true);
          setSearchError(t('addDestination.searchUnavailable'));
        } else if (e instanceof ApiError && e.status === 429) {
          setSearchError(t('addDestination.searchBusy'));
        } else {
          setSearchError(e.message ?? t('errors.unknown'));
        }
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, token, lang, t]);

  const linkToTrip = async (destination: Destination) => {
    try {
      await tripsApi.addDestination(token, tripId, destination.id);
    } catch (e: any) {
      if (e instanceof ApiError && e.status === 409) {
        throw new Error(t('addDestination.alreadyAdded', { city: destination.city }));
      }
      throw e;
    }
    navigation.goBack();
  };

  const pick = async (place: PlaceSuggestion) => {
    if (adding) return;
    setAddError('');
    setAdding(place.placeId);
    try {
      const destination = await destinationsApi.fromPlace(token, place.placeId, {
        lang,
        sessionToken: sessionToken.current,
      });
      // The details call closes the billing session; a new search starts a new one.
      sessionToken.current = newSessionToken();
      await linkToTrip(destination);
    } catch (e: any) {
      setAddError(e.message ?? t('addDestination.createError'));
    } finally {
      setAdding(null);
    }
  };

  const showNoResults = !searching && !searchError && query.trim().length >= MIN_QUERY && results.length === 0;

  return (
    <Screen form>
      <Text style={styles.title} accessibilityRole="header">{t('addDestination.title')}</Text>
      <Text style={styles.subtitle}>
        {manual ? t('addDestination.subtitle') : t('addDestination.searchSubtitle')}
      </Text>

      {manual ? (
        <>
          <ManualDestinationForm onCreated={linkToTrip} />
          {!searchUnavailable ? (
            <Button
              label={t('addDestination.backToSearch')}
              onPress={() => setManual(false)}
              variant="text"
              style={styles.secondary}
            />
          ) : null}
        </>
      ) : (
        <>
          <TextField
            label={t('addDestination.searchLabel')}
            placeholder={t('addDestination.searchPlaceholder')}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            autoFocus
            returnKeyType="search"
          />

          {searching ? (
            <View style={styles.status} accessibilityLiveRegion="polite">
              <ActivityIndicator color={color.primary} />
              <Text style={styles.statusText}>{t('addDestination.searching')}</Text>
            </View>
          ) : null}

          {showNoResults ? (
            <Text style={styles.statusText} accessibilityLiveRegion="polite">
              {t('addDestination.noResults')}
            </Text>
          ) : null}

          <FormError message={searchError || addError} />

          {results.map((place) => (
            <Card
              key={place.placeId}
              onPress={() => pick(place)}
              accessibilityLabel={t('addDestination.pickA11y', { place: place.formattedAddress })}
            >
              <View style={styles.resultRow}>
                <View style={styles.pinChip}>
                  <MapPin color={color.primary} size={layout.iconSize} strokeWidth={layout.iconStroke} />
                </View>
                <View style={styles.resultText}>
                  <Text style={styles.resultTitle}>{place.displayName}</Text>
                  <Text style={styles.resultSubtitle}>{place.formattedAddress}</Text>
                </View>
                {adding === place.placeId ? <ActivityIndicator color={color.primary} /> : null}
              </View>
            </Card>
          ))}

          <Button
            label={t('addDestination.enterManually')}
            onPress={() => setManual(true)}
            variant={searchUnavailable ? 'secondary' : 'text'}
            style={styles.secondary}
          />
        </>
      )}

      <Button label={t('common.cancel')} onPress={() => navigation.goBack()} variant="text" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...type.display, color: color.ink, marginBottom: space.xxs },
  subtitle: { ...type.body, color: color.ink2, marginBottom: space.xl },
  status: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.md },
  statusText: { ...type.caption, color: color.ink2, marginBottom: space.md },
  resultRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  pinChip: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: color.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultText: { flex: 1, gap: space.xxs },
  resultTitle: { ...type.h3, color: color.ink },
  resultSubtitle: { ...type.caption, color: color.ink2 },
  secondary: { marginTop: space.sm },
});
