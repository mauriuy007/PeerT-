// Hermes ships Intl without PluralRules; i18next needs it for `_one`/`_other`
// keys. The polyfill only installs itself when the native one is missing.
import 'intl-pluralrules';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import { AppState } from 'react-native';
import en from './locales/en';
import es from './locales/es';
import { pseudoLocalize } from './pseudo';

/**
 * Launch locales are en + es (design spec §6). To add pt / fr: create
 * `locales/pt.ts` typed as `TranslationShape`, then add it here.
 */
export const SUPPORTED_LANGUAGES = ['en', 'es'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];
const FALLBACK_LANGUAGE: SupportedLanguage = 'en';

export const resources = {
  en: { translation: en },
  es: { translation: es },
  // Dev-only layout check: EXPO_PUBLIC_LOCALE=pseudo
  pseudo: { translation: pseudoLocalize(en) },
} as const;

/**
 * Picks the first device language we support, in the user's preference order.
 * `EXPO_PUBLIC_LOCALE` (en | es | pseudo) overrides it, for testing.
 */
export function detectLanguage(): string {
  const override = process.env.EXPO_PUBLIC_LOCALE;
  if (override && override in resources) return override;
  for (const locale of getLocales()) {
    const code = locale.languageCode;
    if (code && (SUPPORTED_LANGUAGES as readonly string[]).includes(code)) return code;
  }
  return FALLBACK_LANGUAGE;
}

// Guard in case the polyfill above is ever removed.
if (__DEV__ && typeof Intl?.PluralRules !== 'function') {
  console.warn('[i18n] Intl.PluralRules is unavailable: plural keys will not resolve correctly');
}

i18n.use(initReactI18next).init({
  resources,
  lng: detectLanguage(),
  fallbackLng: FALLBACK_LANGUAGE,
  interpolation: { escapeValue: false }, // React Native already escapes
  returnNull: false,
});

// Android lets users change the app language without restarting the app, so
// re-check whenever the app comes back to the foreground (expo-localization docs).
AppState.addEventListener('change', (state) => {
  if (state !== 'active') return;
  const next = detectLanguage();
  if (next !== i18n.language) i18n.changeLanguage(next);
});

/** Language for emails the backend sends on the user's behalf (it has es and en). */
export function emailLanguage(): 'es' | 'en' {
  return i18n.language === 'es' ? 'es' : 'en';
}

/** BCP-47 tag for `Intl` formatting that matches the active UI language. */
export function currentLocaleTag(): string {
  const lang = i18n.language === 'pseudo' ? 'en' : i18n.language;
  const device = getLocales().find((l) => l.languageCode === lang);
  return device?.languageTag ?? lang;
}

export default i18n;
