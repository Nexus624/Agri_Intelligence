import { MAX_SELL_QUANTITY_QTL, SELL_DAY_OPTIONS, isCropId, isLocationId, type CropId, type LocationId } from '@/config/catalog'

/**
 * Validation returns translation KEYS (not text), so messages re-render in the
 * active language when the user switches language while errors are visible.
 */
export type ValidationKey =
  | 'validation.cropRequired'
  | 'validation.quantityRequired'
  | 'validation.quantityNumber'
  | 'validation.quantityPositive'
  | 'validation.quantityTooLarge'
  | 'validation.marketRequired'
  | 'validation.atLeastOneCrop'

export interface FieldError {
  key: ValidationKey
  params?: Record<string, string | number>
}

export interface SellFormInput {
  crop: string
  quantity: string
  /** Where the farmer starts from (any catalogue location). */
  market: string
  /** Days from now: 0 = today. */
  days?: string
}

export interface SellRequest {
  crop: CropId
  quantity: number
  market: LocationId
  days: number
}

export type SellFormErrors = Partial<Record<keyof SellFormInput, FieldError>>

/** Parse a user-typed quantity: accepts "20", " 20.5 ", "1,000". Returns NaN when not a number. */
export function parseQuantity(raw: string): number {
  const cleaned = raw.trim().replace(/,/g, '')
  if (cleaned === '' || !/^[-+]?\d*\.?\d+$/.test(cleaned)) return Number.NaN
  return Number(cleaned)
}

export function validateQuantity(raw: string, { required }: { required: boolean }): FieldError | undefined {
  if (raw.trim() === '') return required ? { key: 'validation.quantityRequired' } : undefined
  const q = parseQuantity(raw)
  if (Number.isNaN(q)) return { key: 'validation.quantityNumber' }
  if (q <= 0) return { key: 'validation.quantityPositive' }
  if (q > MAX_SELL_QUANTITY_QTL) return { key: 'validation.quantityTooLarge', params: { max: MAX_SELL_QUANTITY_QTL } }
  return undefined
}

export function validateSellForm(input: SellFormInput): { errors: SellFormErrors; value?: SellRequest } {
  const errors: SellFormErrors = {}
  if (!isCropId(input.crop)) errors.crop = { key: 'validation.cropRequired' }
  const qErr = validateQuantity(input.quantity, { required: true })
  if (qErr) errors.quantity = qErr
  if (!isLocationId(input.market)) errors.market = { key: 'validation.marketRequired' }
  if (Object.keys(errors).length > 0) return { errors }
  const d = Number(input.days ?? 0)
  const days = (SELL_DAY_OPTIONS as readonly number[]).includes(d) ? d : 0
  return {
    errors,
    value: { crop: input.crop as CropId, quantity: parseQuantity(input.quantity), market: input.market as LocationId, days },
  }
}

/** Read a sell request from URL search params (Best Market page). Invalid → undefined. */
export function sellRequestFromParams(params: URLSearchParams): SellRequest | undefined {
  return validateSellForm({
    crop: params.get('crop') ?? '',
    quantity: params.get('qty') ?? '',
    market: params.get('market') ?? '',
    days: params.get('days') ?? '0',
  }).value
}

export function sellRequestToParams(req: SellRequest): string {
  return new URLSearchParams({ crop: req.crop, qty: String(req.quantity), market: req.market, days: String(req.days) }).toString()
}
