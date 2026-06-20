import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import itCommon from './locales/it/common.json';
import itAuth from './locales/it/auth.json';
import itHub from './locales/it/hub.json';
import itBattle from './locales/it/battle.json';
import enCommon from './locales/en/common.json';
import enAuth from './locales/en/auth.json';
import enHub from './locales/en/hub.json';
import enBattle from './locales/en/battle.json';

export const defaultNS = 'common';
export const resources = {
  it: {
    common: itCommon,
    auth: itAuth,
    hub: itHub,
    battle: itBattle,
  },
  en: {
    common: enCommon,
    auth: enAuth,
    hub: enHub,
    battle: enBattle,
  },
} as const;

export type SupportedLocale = 'it' | 'en';

export function detectBrowserLocale(): SupportedLocale {
  const lang = navigator.language?.slice(0, 2);
  return lang === 'en' ? 'en' : 'it';
}

export function initI18n(locale?: SupportedLocale) {
  const lng = locale ?? detectBrowserLocale();
  if (!i18n.isInitialized) {
    i18n.use(initReactI18next).init({
      resources,
      lng,
      fallbackLng: 'it',
      defaultNS,
      interpolation: { escapeValue: false },
    });
  } else {
    i18n.changeLanguage(lng);
  }
  return i18n;
}

export { i18n };
export { useTranslation, Trans } from 'react-i18next';
