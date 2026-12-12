/**
 * Stable identifiers shared with the backend (app/core/catalog.py). Never translated;
 * display names come from the locale files (`crops.<id>`, `markets.<id>`, `locations.<id>`).
 *
 * The crop catalogue is grouped into vegetables and fruits. Add a crop here, in the backend
 * catalogue and in the locale files to make it available everywhere.
 */
export const CROPS = [
  { id: 'tomato', category: 'vegetable' },
  { id: 'onion', category: 'vegetable' },
  { id: 'potato', category: 'vegetable' },
  { id: 'brinjal', category: 'vegetable' },
  { id: 'green_chilli', category: 'vegetable' },
  { id: 'capsicum', category: 'vegetable' },
  { id: 'cabbage', category: 'vegetable' },
  { id: 'cauliflower', category: 'vegetable' },
  { id: 'carrot', category: 'vegetable' },
  { id: 'beetroot', category: 'vegetable' },
  { id: 'beans', category: 'vegetable' },
  { id: 'okra', category: 'vegetable' },
  { id: 'cucumber', category: 'vegetable' },
  { id: 'bitter_gourd', category: 'vegetable' },
  { id: 'bottle_gourd', category: 'vegetable' },
  { id: 'ridge_gourd', category: 'vegetable' },
  { id: 'pumpkin', category: 'vegetable' },
  { id: 'radish', category: 'vegetable' },
  { id: 'green_peas', category: 'vegetable' },
  { id: 'drumstick', category: 'vegetable' },
  { id: 'sweet_potato', category: 'vegetable' },
  { id: 'spinach', category: 'vegetable' },
  { id: 'coriander_leaves', category: 'vegetable' },
  { id: 'mango', category: 'fruit' },
  { id: 'banana', category: 'fruit' },
  { id: 'grapes', category: 'fruit' },
  { id: 'pomegranate', category: 'fruit' },
  { id: 'papaya', category: 'fruit' },
  { id: 'guava', category: 'fruit' },
  { id: 'sapota', category: 'fruit' },
  { id: 'watermelon', category: 'fruit' },
  { id: 'muskmelon', category: 'fruit' },
  { id: 'pineapple', category: 'fruit' },
  { id: 'orange', category: 'fruit' },
  { id: 'sweet_lime', category: 'fruit' },
  { id: 'lemon', category: 'fruit' },
  { id: 'jackfruit', category: 'fruit' },
  { id: 'custard_apple', category: 'fruit' },
  { id: 'apple', category: 'fruit' },
] as const

export type CropCategory = 'vegetable' | 'fruit'
export type CropId = (typeof CROPS)[number]['id']
export const CROP_IDS = CROPS.map((c) => c.id) as CropId[]

export const CROP_CATEGORY: Record<CropId, CropCategory> = CROPS.reduce(
  (acc, c) => ({ ...acc, [c.id]: c.category }),
  {} as Record<CropId, CropCategory>,
)

export const CROPS_BY_CATEGORY: Record<CropCategory, CropId[]> = {
  vegetable: CROPS.filter((c) => c.category === 'vegetable').map((c) => c.id),
  fruit: CROPS.filter((c) => c.category === 'fruit').map((c) => c.id),
}

export const MARKET_IDS = ['hubballi', 'bengaluru', 'belagavi'] as const
/** Where a farmer can start from: the three markets plus nearby towns. */
export const LOCATION_IDS = [
  'hubballi',
  'bengaluru',
  'belagavi',
  'dharwad',
  'haveri',
  'gadag',
  'davanagere',
  'tumakuru',
  'kolar',
  'chikkaballapur',
] as const

export type MarketId = (typeof MARKET_IDS)[number]
export type LocationId = (typeof LOCATION_IDS)[number]

export const isCropId = (v: unknown): v is CropId => typeof v === 'string' && (CROP_IDS as readonly string[]).includes(v)
export const isMarketId = (v: unknown): v is MarketId =>
  typeof v === 'string' && (MARKET_IDS as readonly string[]).includes(v)
export const isLocationId = (v: unknown): v is LocationId =>
  typeof v === 'string' && (LOCATION_IDS as readonly string[]).includes(v)

/** Upper bound for a single farmer's selling quantity, to catch typos (e.g. 20000 instead of 20). */
export const MAX_SELL_QUANTITY_QTL = 10_000
/** Selling day offsets offered in the forms: 0 = today (observed price), 1..7 = predicted price. */
export const SELL_DAY_OPTIONS = [0, 1, 2, 3, 5, 7] as const

/** Fixed colour per market, used in every chart so a market keeps one colour everywhere. */
export const MARKET_COLORS: Record<MarketId, string> = {
  hubballi: '#0f9d6b',
  bengaluru: '#2563eb',
  belagavi: '#d97706',
}

/** Status colours for map marks (always shown with a text label too). */
export const STATUS_COLORS = {
  surplus: '#dc2626',
  shortage: '#d97706',
  balanced: '#059669',
  unknown: '#64748b',
} as const
