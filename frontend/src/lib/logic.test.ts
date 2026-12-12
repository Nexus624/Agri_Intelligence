import { formatCurrency, formatDate, formatPercent } from './format'
import { loadLastSellRequest, loadPreferences, saveLastSellRequest, savePreferences } from './preferences'
import { computeTrend } from './trend'
import { parseQuantity, sellRequestFromParams, sellRequestToParams, validateQuantity, validateSellForm } from './validation'

describe('sell form validation', () => {
  it('requires crop, quantity and market', () => {
    const { errors, value } = validateSellForm({ crop: '', quantity: '', market: '' })
    expect(value).toBeUndefined()
    expect(errors.crop?.key).toBe('validation.cropRequired')
    expect(errors.quantity?.key).toBe('validation.quantityRequired')
    expect(errors.market?.key).toBe('validation.marketRequired')
  })

  it.each([
    ['abc', 'validation.quantityNumber'],
    ['12kg', 'validation.quantityNumber'],
    ['0', 'validation.quantityPositive'],
    ['-5', 'validation.quantityPositive'],
    ['20000', 'validation.quantityTooLarge'],
  ])('rejects quantity %s', (q, key) => {
    expect(validateQuantity(q, { required: true })?.key).toBe(key)
  })

  it('accepts valid input and parses commas/decimals', () => {
    expect(parseQuantity(' 1,250.5 ')).toBe(1250.5)
    const { value } = validateSellForm({ crop: 'tomato', quantity: '20', market: 'hubballi' })
    expect(value).toEqual({ crop: 'tomato', quantity: 20, market: 'hubballi', days: 0 })
  })

  it('rejects unknown crop / market identifiers', () => {
    const { errors } = validateSellForm({ crop: 'mango', quantity: '5', market: 'mumbai' })
    expect(errors.crop).toBeDefined()
    expect(errors.market).toBeDefined()
  })

  it('optional quantity may be empty', () => {
    expect(validateQuantity('', { required: false })).toBeUndefined()
  })

  it('round-trips a request through URL params and rejects tampered params', () => {
    const req = { crop: 'onion' as const, quantity: 12.5, market: 'belagavi' as const, days: 0 }
    expect(sellRequestFromParams(new URLSearchParams(sellRequestToParams(req)))).toEqual(req)
    expect(sellRequestFromParams(new URLSearchParams('crop=onion&qty=-1&market=belagavi'))).toBeUndefined()
  })
})

describe('price trend', () => {
  it('needs a previous observation — never guesses', () => {
    expect(computeTrend(undefined, 2000)).toBeNull()
    expect(computeTrend(0, 2000)).toBeNull()
  })
  it('classifies up / down / flat with a 2% threshold', () => {
    expect(computeTrend(2000, 2100)?.trend).toBe('up')
    expect(computeTrend(2000, 1900)?.trend).toBe('down')
    expect(computeTrend(2000, 2030)?.trend).toBe('flat')
    expect(computeTrend(2000, 2100)?.change).toBeCloseTo(0.05)
  })
})

describe('formatting', () => {
  it('uses Indian digit grouping and rupee sign', () => {
    expect(formatCurrency(245000)).toBe('₹2,45,000')
    expect(formatPercent(0.05)).toBe('+5%')
  })
  it('localises dates per language', () => {
    expect(formatDate('2026-12-12', 'en')).toMatch(/12 Dec 2026/)
    expect(formatDate('2026-12-12', 'kn')).toMatch(/ಡಿಸೆಂ/)
  })
})

describe('preferences (device storage)', () => {
  it('saves and loads, ignoring corrupted values', () => {
    expect(loadPreferences()).toEqual({ crops: [], usualQuantity: undefined, homeMarket: undefined })
    savePreferences({ crops: ['tomato'], usualQuantity: 20, homeMarket: 'hubballi' })
    expect(loadPreferences()).toEqual({ crops: ['tomato'], usualQuantity: 20, homeMarket: 'hubballi' })
    window.localStorage.setItem('agri-intelligence.farmer-preferences', '{"crops":["mango"],"usualQuantity":-3}')
    expect(loadPreferences().crops).toEqual([])
    window.localStorage.setItem('agri-intelligence.farmer-preferences', 'not json')
    expect(loadPreferences().crops).toEqual([])
  })
  it('stores the last sell request', () => {
    expect(loadLastSellRequest()).toBeUndefined()
    saveLastSellRequest({ crop: 'onion', quantity: 8, market: 'bengaluru', days: 3 })
    expect(loadLastSellRequest()).toEqual({ crop: 'onion', quantity: 8, market: 'bengaluru', days: 3 })
  })
})
