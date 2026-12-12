import en from '@/locales/en.json'
import hi from '@/locales/hi.json'
import kn from '@/locales/kn.json'
import ml from '@/locales/ml.json'
import mr from '@/locales/mr.json'
import ta from '@/locales/ta.json'
import te from '@/locales/te.json'
import i18n, { LANGUAGE_STORAGE_KEY, detectInitialLanguage, setLanguage } from '@/i18n'

type Json = string | Json[] | { [k: string]: Json }

/** Flatten to "a.b.c" → value, keeping arrays as a single leaf with their length. */
function flatten(obj: Json, prefix = ''): Record<string, string> {
  if (typeof obj === 'string') return { [prefix]: obj }
  if (Array.isArray(obj)) return { [prefix]: `array:${obj.length}`, ...Object.assign({}, ...obj.map((v, i) => flatten(v, `${prefix}[${i}]`))) }
  return Object.assign({}, ...Object.entries(obj).map(([k, v]) => flatten(v, prefix ? `${prefix}.${k}` : k)))
}

describe('translation files', () => {
  const fen = flatten(en as Json)
  const fkn = flatten(kn as Json)

  it('English and Kannada have exactly the same keys and array lengths', () => {
    expect(Object.keys(fkn).sort()).toEqual(Object.keys(fen).sort())
    for (const [k, v] of Object.entries(fen)) if (v.startsWith('array:')) expect(fkn[k], k).toBe(v)
  })

  it('has no empty strings', () => {
    for (const [k, v] of [...Object.entries(fen), ...Object.entries(fkn)]) expect(v.trim(), k).not.toBe('')
  })

  it('keeps the same {{placeholders}} in both languages', () => {
    const vars = (s: string) => (s.match(/{{\s*\w+\s*}}/g) ?? []).sort()
    for (const k of Object.keys(fen)) expect(vars(fkn[k]), k).toEqual(vars(fen[k]))
  })

  it('Kannada values are actually Kannada (except brand / language names)', () => {
    const allowedLatin = new Set(['app.name', 'language.en', 'common.notAvailable'])
    const kannada = /[ಀ-೿]/
    for (const [k, v] of Object.entries(fkn)) {
      if (allowedLatin.has(k) || k.startsWith('language.') || v.startsWith('array:')) continue
      expect(kannada.test(v), `${k} = ${v}`).toBe(true)
    }
  })

  it('uses the required farmer-facing wording', () => {
    expect(kn.home.hero.greeting).toBe('ನಮಸ್ಕಾರ ರೈತರೇ!')
    expect(kn.home.hero.subtitle).toBe('ನಿಮ್ಮ ಬೆಳೆಗೆ ಉತ್ತಮ ಮಾರುಕಟ್ಟೆಯನ್ನು ಹುಡುಕಿ.')
    expect(kn.sellForm.submit).toBe('ಉತ್ತಮ ಮಾರುಕಟ್ಟೆ ಹುಡುಕಿ')
    expect(kn.assistant.title).toBe('ನಿಮ್ಮ ಕೃಷಿ ಬುದ್ಧಿವಂತಿಕೆ ಸಹಾಯಕ')
    expect([kn.markets.hubballi, kn.markets.bengaluru, kn.markets.belagavi]).toEqual(['ಹುಬ್ಬಳ್ಳಿ', 'ಬೆಂಗಳೂರು', 'ಬೆಳಗಾವಿ'])
    expect([kn.crops.tomato, kn.crops.onion]).toEqual(['ಟೊಮೇಟೊ', 'ಈರುಳ್ಳಿ'])
    expect(kn.units.quintal).toBe('ಕ್ವಿಂಟಾಲ್')
    const navKn = ['home', 'myCrops', 'marketPrices', 'pricePrediction', 'bestMarket', 'alerts', 'reports', 'settings'].map(
      (k) => kn.nav.items[k as keyof typeof kn.nav.items].label,
    )
    expect(navKn).toEqual(['ಮುಖಪುಟ', 'ನನ್ನ ಬೆಳೆಗಳು', 'ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು', 'ಬೆಲೆ ಮುನ್ಸೂಚನೆ', 'ಉತ್ತಮ ಮಾರುಕಟ್ಟೆ', 'ಎಚ್ಚರಿಕೆಗಳು', 'ವರದಿಗಳು', 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು'])
    expect(Object.keys(kn.nav.items)).toHaveLength(13)
    expect(en.app.tagline).toBe('SMART AGRICULTURE. SMARTER DECISIONS.')
  })
})

describe('additional languages', () => {
  const fen = Object.keys(flatten(en as Json))
  const others = { hi, te, mr, ta, ml }

  it('use only keys that exist in English (so nothing is orphaned)', () => {
    for (const [code, file] of Object.entries(others)) {
      for (const key of Object.keys(flatten(file as Json))) expect(fen, `${code}: ${key}`).toContain(key)
    }
  })

  it('translate the navigation and every crop name', () => {
    for (const [code, file] of Object.entries(others)) {
      const f = file as typeof en
      expect(Object.keys(f.nav.items), code).toHaveLength(13)
      for (const crop of Object.keys(en.crops).filter((c) => !['searchPlaceholder', 'categoryFilter', 'allCategories', 'noMatches'].includes(c))) {
        expect((f.crops as Record<string, string>)[crop], `${code}.${crop}`).toBeTruthy()
      }
    }
  })
})

describe('language persistence', () => {
  it('defaults to English, then remembers the saved choice', async () => {
    expect(detectInitialLanguage()).toBe('en')
    await setLanguage('kn')
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('kn')
    expect(detectInitialLanguage()).toBe('kn') // what the app reads after a refresh
    expect(i18n.language).toBe('kn')
    expect(document.documentElement.lang).toBe('kn')
  })

  it('ignores a corrupted stored value', async () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'xx')
    expect(detectInitialLanguage()).toBe('en')
    await setLanguage('hi')
    expect(detectInitialLanguage()).toBe('hi')
  })
})
