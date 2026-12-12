import { useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Input } from '@/components/ui/input'
import {
  CROP_CATEGORY,
  CROPS_BY_CATEGORY,
  MARKET_IDS,
  type CropCategory,
  type CropId,
  type MarketId,
} from '@/config/catalog'
import { cn } from '@/lib/utils'
import { CropIcon } from './CropIcon'
import { Segmented } from '@/components/ui/segmented'

const CATEGORIES: CropCategory[] = ['vegetable', 'fruit']

/**
 * Searchable crop selector grouped into Vegetables and Fruits. 39 crops do not fit in a segmented
 * control, so this opens a small panel with a search box and a category filter.
 */
export function CropPicker({
  value,
  onChange,
  size,
}: {
  value: CropId
  onChange: (c: CropId) => void
  size?: 'sm' | 'md'
}) {
  const { t } = useTranslation()
  // Category names are static keys; a small helper keeps the typed t() happy.
  const categoryLabel = (cat: CropCategory) =>
    cat === 'vegetable' ? t('cropCategories.vegetable') : t('cropCategories.fruit')
  const [open, setOpen] = useState(false)
  const [dropUp, setDropUp] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<CropCategory | 'all'>('all')

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    return CATEGORIES.flatMap((cat) =>
      CROPS_BY_CATEGORY[cat]
        .filter(() => category === 'all' || cat === category)
        .filter((id) => !q || t(`crops.${id}`).toLowerCase().includes(q) || id.includes(q)),
    )
  }, [query, category, t])

  const choose = (id: CropId) => {
    onChange(id)
    setOpen(false)
    setQuery('')
  }

  // Open upward when the button sits low on a short screen, so the list stays reachable.
  const toggle = () => {
    if (!open) {
      const rect = wrapperRef.current?.getBoundingClientRect()
      setDropUp(
        !!rect && window.innerHeight - rect.bottom < Math.min(420, window.innerHeight * 0.6),
      )
    }
    setOpen((o) => !o)
  }

  return (
    <div className="relative" ref={wrapperRef}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${t('pickers.crop')}: ${t(`crops.${value}`)}`}
        onClick={toggle}
        className={cn(
          'flex w-full items-center gap-2 rounded-full border border-input bg-white/90 font-semibold shadow-sm transition-colors hover:border-primary/50 sm:w-auto',
          size === 'sm' ? 'min-h-9 px-3 text-sm' : 'min-h-11 px-4 text-base',
        )}
      >
        <CropIcon crop={value} className="size-6" />
        <span className="flex-1 text-left">{t(`crops.${value}`)}</span>
        <ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label={t('common.close')}
            className="fixed inset-0 z-30 cursor-default bg-slate-900/20"
            onClick={() => setOpen(false)}
          />
          <div
            role="dialog"
            aria-label={t('pickers.crop')}
            className={cn(
              'absolute left-0 z-40 flex max-h-[80vh] w-[min(92vw,26rem)] flex-col rounded-2xl border bg-white p-3 shadow-2xl max-sm:fixed max-sm:inset-x-3 max-sm:w-auto',
              'max-sm:top-20 max-sm:bottom-auto',
              dropUp ? 'bottom-full mb-2 max-sm:bottom-auto' : 'top-full mt-2',
            )}
          >
            <div className="relative">
              <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden />
              <Input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('crops.searchPlaceholder')}
                aria-label={t('crops.searchPlaceholder')}
                className="pl-9"
              />
            </div>
            <div className="mt-3">
              <Segmented
                label={t('crops.categoryFilter')}
                value={category}
                onChange={setCategory}
                size="sm"
                options={[
                  { value: 'all', label: t('crops.allCategories') },
                  ...CATEGORIES.map((c) => ({ value: c, label: categoryLabel(c) })),
                ]}
              />
            </div>
            <div className="mt-3 max-h-[min(45vh,20rem)] overflow-y-auto pr-1">
              {matches.length === 0 ? (
                <p className="text-muted-foreground py-6 text-center text-sm">{t('crops.noMatches')}</p>
              ) : (
                CATEGORIES.map((cat) => {
                  const ids = matches.filter((id) => CROP_CATEGORY[id] === cat)
                  if (!ids.length) return null
                  return (
                    <div key={cat} className="mb-3">
                      <div className="text-muted-foreground px-1 pb-1 text-xs font-bold tracking-wide uppercase">
                        {categoryLabel(cat)}
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        {ids.map((id) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => choose(id)}
                            aria-pressed={id === value}
                            className={cn(
                              'flex min-h-11 items-center gap-2 rounded-xl px-2 py-1.5 text-left text-sm font-medium outline-none hover:bg-secondary focus-visible:ring-[3px] focus-visible:ring-ring/50',
                              id === value && 'bg-secondary',
                            )}
                          >
                            <CropIcon crop={id} className="size-6 shrink-0" />
                            <span className="flex-1">{t(`crops.${id}`)}</span>
                            {id === value && <Check className="text-primary size-4 shrink-0" aria-hidden />}
                          </button>
                        ))}
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export function MarketPicker({
  value,
  onChange,
  size,
}: {
  value: MarketId
  onChange: (m: MarketId) => void
  size?: 'sm' | 'md'
}) {
  const { t } = useTranslation()
  return (
    <Segmented
      label={t('pickers.market')}
      value={value}
      onChange={onChange}
      size={size}
      options={MARKET_IDS.map((m) => ({ value: m, label: t(`markets.${m}`) }))}
    />
  )
}
