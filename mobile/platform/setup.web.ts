/**
 * Browser-only start-up. The expo-font plugin embeds B612 in the native apps;
 * on the web both weights have to be declared under one family, because the
 * styles pick them by `fontWeight`.
 */
import { Asset } from 'expo-asset';
import i18n from '../i18n';

const faces = [
  { weight: 400, file: require('../assets/fonts/B612-Regular.ttf') },
  { weight: 700, file: require('../assets/fonts/B612-Bold.ttf') },
];

const style = document.createElement('style');
style.textContent = faces
  .map(({ weight, file }) => (
    `@font-face{font-family:B612;font-weight:${weight};font-display:swap;src:url("${Asset.fromModule(file).uri}") format("truetype")}`
  ))
  .join('');
document.head.appendChild(style);

const setLanguage = (lang: string) => { document.documentElement.lang = lang; };
setLanguage(i18n.language);
i18n.on('languageChanged', setLanguage);
