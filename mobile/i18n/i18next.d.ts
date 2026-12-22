import 'i18next';
import type en from './locales/en';

// Type-safe keys: t('home.title') autocompletes, t('home.typo') fails tsc.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: typeof en };
  }
}
