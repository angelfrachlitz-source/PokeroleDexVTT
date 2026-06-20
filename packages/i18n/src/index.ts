import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import itCommon from './locales/it/common.json';
import itAuth from './locales/it/auth.json';
import itHub from './locales/it/hub.json';
import itBattle from './locales/it/battle.json';
import itCampaign from './locales/it/campaign.json';
import itSheets from './locales/it/sheets.json';
import itRoguelike from './locales/it/roguelike.json';
import itManual from './locales/it/manual.json';

import enCommon from './locales/en/common.json';
import enAuth from './locales/en/auth.json';
import enHub from './locales/en/hub.json';
import enBattle from './locales/en/battle.json';
import enCampaign from './locales/en/campaign.json';
import enSheets from './locales/en/sheets.json';
import enRoguelike from './locales/en/roguelike.json';
import enManual from './locales/en/manual.json';

export const defaultNS = 'common';
export const resources = {
  it: {
    common: itCommon,
    auth: itAuth,
    hub: itHub,
    battle: itBattle,
    campaign: itCampaign,
    sheets: itSheets,
    roguelike: itRoguelike,
    manual: itManual,
  },
  en: {
    common: enCommon,
    auth: enAuth,
    hub: enHub,
    battle: enBattle,
    campaign: enCampaign,
    sheets: enSheets,
    roguelike: enRoguelike,
    manual: enManual,
  },
} as const;

export type SupportedLocale = 'it' | 'en';

const LOCALE_STORAGE_KEY = 'pokeroledex.locale';

export function detectBrowserLocale(): SupportedLocale {
  if (typeof window !== 'undefined') {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (stored === 'it' || stored === 'en') return stored;
  }
  const lang = typeof navigator !== 'undefined' ? navigator.language?.slice(0, 2) : 'it';
  return lang === 'en' ? 'en' : 'it';
}

export function setLocale(locale: SupportedLocale) {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  }
  i18n.changeLanguage(locale);
}

export function initI18n(locale?: SupportedLocale) {
  const lng = locale ?? detectBrowserLocale();
  if (!i18n.isInitialized) {
    i18n.use(initReactI18next).init({
      resources,
      lng,
      fallbackLng: 'it',
      defaultNS,
      ns: ['common', 'auth', 'hub', 'battle', 'campaign', 'sheets', 'roguelike', 'manual'],
      interpolation: { escapeValue: false },
    });
  } else {
    i18n.changeLanguage(lng);
  }
  return i18n;
}

export { i18n };
export { useTranslation, Trans } from 'react-i18next';
