import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from '@/locales/en.json'
import hi from '@/locales/hi.json'
import kn from '@/locales/kn.json'
import ml from '@/locales/ml.json'
import mr from '@/locales/mr.json'
import ta from '@/locales/ta.json'
import te from '@/locales/te.json'

/**
 * Central i18n setup. All UI text lives in src/locales/*.json — components call
 * `t('some.key')` and never hard-code strings. Switching language re-renders every
 * component using `useTranslation()` instantly, without a page reload.
 *
 * A key missing from a language file falls back to English (fallbackLng), so an incomplete
 * translation never shows a raw key.
 */
export const SUPPORTED_LANGUAGES = ['en', 'kn', 'hi', 'te', 'mr', 'ta', 'ml'] as const
export type Language = (typeof SUPPORTED_LANGUAGES)[number]
export const LANGUAGE_STORAGE_KEY = 'agri-intelligence.language'

export const resources = {
  en: { translation: en },
  kn: { translation: kn },
  hi: { translation: hi },
  te: { translation: te },
  mr: { translation: mr },
  ta: { translation: ta },
  ml: { translation: ml },
} as const

/** Each language is written in its own script so a farmer can always find it. */
export const LANGUAGE_NAMES: Record<Language, string> = {
  en: 'English',
  kn: 'ಕನ್ನಡ',
  hi: 'हिन्दी',
  te: 'తెలుగు',
  mr: 'मराठी',
  ta: 'தமிழ்',
  ml: 'മലയാളം',
}

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (SUPPORTED_LANGUAGES as readonly string[]).includes(value)
}

/** Saved choice → otherwise English. (Read on every app start = persistence after refresh.) */
export function detectInitialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
    if (isLanguage(saved)) return saved
  } catch {
    // localStorage unavailable (private mode) — fall through to default.
  }
  return 'en'
}

function applyDocumentLanguage(lng: string) {
  if (typeof document !== 'undefined') document.documentElement.lang = lng
}

export async function setLanguage(lng: Language) {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lng)
  } catch {
    // ignore storage failures; the switch still works for this session
  }
  await i18n.changeLanguage(lng)
}

i18n.on('languageChanged', applyDocumentLanguage)

void i18n.use(initReactI18next).init({
  resources,
  lng: detectInitialLanguage(),
  fallbackLng: 'en',
  supportedLngs: SUPPORTED_LANGUAGES,
  interpolation: { escapeValue: false }, // React already escapes output
  returnNull: false,
  initAsync: false, // resources are bundled, so initialise synchronously
})
applyDocumentLanguage(i18n.language)

export default i18n
