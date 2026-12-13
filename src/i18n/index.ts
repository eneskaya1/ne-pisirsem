import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './en';
import tr from './tr';

export type Lang = 'tr' | 'en';

/** Turkish is the default. English only when the device language is English. */
export function deviceLanguage(): Lang {
  try {
    return getLocales()[0]?.languageCode === 'en' ? 'en' : 'tr';
  } catch {
    return 'tr';
  }
}

const i18n = createInstance();

void i18n.use(initReactI18next).init({
  resources: { tr: { translation: tr }, en: { translation: en } },
  lng: deviceLanguage(),
  fallbackLng: 'tr',
  interpolation: { escapeValue: false },
  returnNull: false,
  returnEmptyString: true, // English has no word for "adet"; keep the empty label
});

export default i18n;
