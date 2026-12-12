import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { CROPS_BY_CATEGORY, LOCATION_IDS, SELL_DAY_OPTIONS } from '@/config/catalog'
import { findNavItem } from '@/config/navigation'
import { loadPreferences, saveLastSellRequest } from '@/lib/preferences'
import { sellRequestToParams, validateSellForm, type FieldError, type SellFormErrors, type SellFormInput, type SellRequest } from '@/lib/validation'

/**
 * Home-page "Find Best Market" form. Validates in the browser (messages in the
 * active language), saves the request on this device and opens the Best Market
 * page with the request in the URL. Defaults come from the farmer's "My Crops".
 */
export function SellForm({ initial, onSubmitted }: { initial?: SellRequest; onSubmitted?: (r: SellRequest) => void } = {}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [values, setValues] = useState<SellFormInput>(() => {
    if (initial) return { crop: initial.crop, quantity: String(initial.quantity), market: initial.market, days: String(initial.days) }
    const prefs = loadPreferences()
    return { crop: prefs.crops[0] ?? '', quantity: prefs.usualQuantity ? String(prefs.usualQuantity) : '', market: prefs.homeMarket ?? '', days: '0' }
  })
  const [errors, setErrors] = useState<SellFormErrors>({})
  const tErr = (e?: FieldError) => (e ? t(e.key, e.params ?? {}) : undefined)

  const update = (field: keyof SellFormInput) => (value: string) => {
    setValues((v) => ({ ...v, [field]: value }))
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }))
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const result = validateSellForm(values)
    setErrors(result.errors)
    if (!result.value) {
      const first = (['crop', 'quantity', 'market'] as const).find((f) => result.errors[f])
      if (first) document.getElementById(`sell-${first}`)?.focus()
      return
    }
    saveLastSellRequest(result.value)
    if (onSubmitted) return onSubmitted(result.value)
    navigate(`${findNavItem('bestMarket').path}?${sellRequestToParams(result.value)}`)
  }

  return (
    <form onSubmit={onSubmit} noValidate className="glass flex flex-col gap-4 rounded-2xl p-5 sm:p-6" aria-labelledby="sell-form-title">
      <h2 id="sell-form-title" className="text-xl font-bold">
        {t('sellForm.title')}
      </h2>
      <div className="grid gap-4">
        <FormField id="sell-crop" label={t('sellForm.crop')} error={tErr(errors.crop)}>
          {(aria) => (
            <NativeSelect {...aria} value={values.crop} onChange={(e) => update('crop')(e.target.value)}>
              <option value="">{t('sellForm.cropPlaceholder')}</option>
              <optgroup label={t('cropCategories.vegetable')}>
                {CROPS_BY_CATEGORY.vegetable.map((c) => (
                  <option key={c} value={c}>
                    {t(`crops.${c}`)}
                  </option>
                ))}
              </optgroup>
              <optgroup label={t('cropCategories.fruit')}>
                {CROPS_BY_CATEGORY.fruit.map((c) => (
                  <option key={c} value={c}>
                    {t(`crops.${c}`)}
                  </option>
                ))}
              </optgroup>
            </NativeSelect>
          )}
        </FormField>
        <FormField id="sell-quantity" label={t('sellForm.quantity')} hint={t('sellForm.quantityHint')} error={tErr(errors.quantity)}>
          {(aria) => (
            <Input
              {...aria}
              inputMode="decimal"
              autoComplete="off"
              placeholder={t('sellForm.quantityPlaceholder')}
              value={values.quantity}
              onChange={(e) => update('quantity')(e.target.value)}
            />
          )}
        </FormField>
      </div>
      <FormField id="sell-market" label={t('sellForm.market')} error={tErr(errors.market)}>
        {(aria) => (
          <NativeSelect {...aria} value={values.market} onChange={(e) => update('market')(e.target.value)}>
            <option value="">{t('sellForm.marketPlaceholder')}</option>
            {LOCATION_IDS.map((m) => (
              <option key={m} value={m}>
                {t(`locations.${m}`)}
              </option>
            ))}
          </NativeSelect>
        )}
      </FormField>
      <FormField id="sell-days" label={t('sellForm.when')}>
        {(aria) => (
          <NativeSelect {...aria} value={values.days ?? '0'} onChange={(e) => update('days')(e.target.value)}>
            {SELL_DAY_OPTIONS.map((d) => (
              <option key={d} value={String(d)}>
                {d === 0 ? t('sellForm.today') : t('sellForm.inDays', { count: d })}
              </option>
            ))}
          </NativeSelect>
        )}
      </FormField>
      <Button type="submit" size="xl" className="w-full">
        <Search /> {t('sellForm.submit')}
      </Button>
    </form>
  )
}
