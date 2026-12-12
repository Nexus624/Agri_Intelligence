import { useMemo, useState, type FormEvent } from 'react'
import { Check, CheckCircle2, Lock, Save, Search, Tag } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { CropIcon } from '@/components/common/CropIcon'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { DataGate } from '@/components/common/DataGate'
import { MarketPriceCard, toMarketPrice } from '@/components/common/MarketPriceCard'
import { QueryView } from '@/components/common/QueryView'
import { Section } from '@/components/common/Section'
import { useApiQuery } from '@/hooks/useApiQuery'
import { api } from '@/lib/api'
import { CROPS_BY_CATEGORY, LOCATION_IDS, isLocationId, type CropCategory, type CropId } from '@/config/catalog'
import { Segmented } from '@/components/ui/segmented'
import { loadPreferences, savePreferences } from '@/lib/preferences'
import { parseQuantity, validateQuantity, type FieldError } from '@/lib/validation'
import { cn } from '@/lib/utils'

/** Farmer preferences, stored only on this device. Used to pre-fill the Home form. */
export function MyCropsPage() {
  const { t } = useTranslation()
  const initial = loadPreferences()
  const [crops, setCrops] = useState<CropId[]>(initial.crops)
  const [quantity, setQuantity] = useState(initial.usualQuantity ? String(initial.usualQuantity) : '')
  const [market, setMarket] = useState<string>(initial.homeMarket ?? '')
  const [errors, setErrors] = useState<{ crops?: FieldError; quantity?: FieldError }>({})
  const [saved, setSaved] = useState(false)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<CropCategory | 'all'>('all')

  const toggle = (c: CropId) => {
    setSaved(false)
    setErrors((e) => ({ ...e, crops: undefined }))
    setCrops((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c]))
  }

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (['vegetable', 'fruit'] as CropCategory[])
      .filter((cat) => category === 'all' || cat === category)
      .map((cat) => ({
        cat,
        ids: CROPS_BY_CATEGORY[cat].filter(
          (id) => !q || t(`crops.${id}`).toLowerCase().includes(q) || id.includes(q),
        ),
      }))
  }, [query, category, t])

  const renderCrop = (c: CropId) => {
    const on = crops.includes(c)
    return (
      <button
        key={c}
        type="button"
        aria-pressed={on}
        onClick={() => toggle(c)}
        className={cn(
          'flex min-h-20 items-center gap-4 rounded-2xl border-2 bg-white/70 p-4 text-left transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
          on ? 'border-primary bg-secondary shadow-md' : 'hover:border-primary/40 border-transparent',
        )}
      >
        <CropIcon crop={c} className="size-12" />
        <span className="flex-1 text-lg font-semibold">{t(`crops.${c}`)}</span>
        <span
          className={cn('flex size-7 items-center justify-center rounded-full border-2', on ? 'bg-primary border-primary text-white' : 'border-input')}
          aria-hidden
        >
          {on && <Check className="size-4" />}
        </span>
        {on && <span className="sr-only">{t('myCrops.selected')}</span>}
      </button>
    )
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const next = {
      crops: crops.length ? undefined : ({ key: 'validation.atLeastOneCrop' } as FieldError),
      quantity: validateQuantity(quantity, { required: false }),
    }
    setErrors(next)
    if (next.crops || next.quantity) {
      setSaved(false)
      return
    }
    savePreferences({
      crops,
      usualQuantity: quantity.trim() ? parseQuantity(quantity) : undefined,
      homeMarket: isLocationId(market) ? market : undefined,
    })
    setSaved(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader navKey="myCrops" />
      <Card>
        <CardContent>
          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
            <fieldset aria-describedby={errors.crops ? 'crops-error' : 'crops-hint'}>
              <legend className="text-lg font-semibold">{t('myCrops.chooseTitle')}</legend>
              <p id="crops-hint" className="text-muted-foreground mt-1 text-sm">
                {t('myCrops.chooseHint')}
              </p>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative sm:max-w-xs">
                  <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden />
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t('crops.searchPlaceholder')}
                    aria-label={t('crops.searchPlaceholder')}
                    className="pl-9"
                  />
                </div>
                <Segmented
                  label={t('crops.categoryFilter')}
                  value={category}
                  onChange={setCategory}
                  size="sm"
                  options={[
                    { value: 'all', label: t('crops.allCategories') },
                    { value: 'vegetable', label: t('cropCategories.vegetable') },
                    { value: 'fruit', label: t('cropCategories.fruit') },
                  ]}
                />
              </div>
              {matches.every((g) => g.ids.length === 0) ? (
                <p className="text-muted-foreground mt-3">{t('crops.noMatches')}</p>
              ) : (
                matches.map(({ cat, ids }) =>
                  ids.length ? (
                    <div key={cat} className="mt-4">
                      <h3 className="text-muted-foreground mb-2 text-sm font-bold tracking-wide uppercase">
                        {t(`cropCategories.${cat}`)} ({ids.length})
                      </h3>
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{ids.map(renderCrop)}</div>
                    </div>
                  ) : null,
                )
              )}
              {errors.crops && (
                <p id="crops-error" role="alert" className="text-destructive mt-2 text-sm font-medium">
                  {t(errors.crops.key)}
                </p>
              )}
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="usual-quantity"
                label={`${t('myCrops.usualQuantity')} (${t('units.quintals')})`}
                hint={t('myCrops.usualQuantityHint')}
                error={errors.quantity ? t(errors.quantity.key, errors.quantity.params ?? {}) : undefined}
              >
                {(aria) => (
                  <Input
                    {...aria}
                    inputMode="decimal"
                    value={quantity}
                    placeholder={t('sellForm.quantityPlaceholder')}
                    onChange={(e) => {
                      setSaved(false)
                      setQuantity(e.target.value)
                    }}
                  />
                )}
              </FormField>
              <FormField id="home-market" label={t('myCrops.homeMarket')} hint={t('myCrops.homeMarketHint')}>
                {(aria) => (
                  <NativeSelect
                    {...aria}
                    value={market}
                    onChange={(e) => {
                      setSaved(false)
                      setMarket(e.target.value)
                    }}
                  >
                    <option value="">{t('sellForm.marketPlaceholder')}</option>
                    {LOCATION_IDS.map((m) => (
                      <option key={m} value={m}>
                        {t(`locations.${m}`)}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </FormField>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button type="submit" size="xl">
                <Save /> {t('myCrops.save')}
              </Button>
              <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
                <Lock className="size-4" aria-hidden /> {t('myCrops.storedNote')}
              </p>
            </div>
            <div role="status" aria-live="polite">
              {saved && (
                <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 font-medium text-emerald-800">
                  <CheckCircle2 className="size-5" aria-hidden /> {t('myCrops.saved')}
                </p>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
      <DataGate>{(a, v) => <TodayPrices crops={crops} version={v} synthetic={a.source_type === 'synthetic'} />}</DataGate>
    </div>
  )
}

function TodayPrices({ crops, version, synthetic }: { crops: CropId[]; version: number; synthetic: boolean }) {
  const { t } = useTranslation()
  const q = useApiQuery(() => api.prices(), [version])
  return (
    <Section icon={<Tag className="size-5" />} title={t('myCrops.todayTitle')}>
      {crops.length === 0 ? (
        <p className="text-muted-foreground">{t('myCrops.todayEmpty')}</p>
      ) : (
        <QueryView q={q}>
          {(d) => (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {d.prices
                .filter((p) => crops.includes(p.commodity))
                .map((p) => (
                  <MarketPriceCard key={`${p.commodity}-${p.market}`} data={toMarketPrice(p, synthetic)} />
                ))}
            </div>
          )}
        </QueryView>
      )}
    </Section>
  )
}
