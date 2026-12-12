import { useState, type FormEvent } from 'react'
import { CheckCircle2, Globe, RotateCcw, Save, SlidersHorizontal } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ApiErrorView } from '@/components/common/ApiErrorView'
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher'
import { ModeSwitcher } from '@/components/common/ModeSwitcher'
import { PageHeader } from '@/components/common/PageHeader'
import { QueryView } from '@/components/common/QueryView'
import { Section } from '@/components/common/Section'
import { SystemStatusCard } from '@/components/common/SystemStatusCard'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CROP_IDS, MARKET_IDS, type CropId } from '@/config/catalog'
import { NativeSelect } from '@/components/ui/native-select'
import { env } from '@/config/env'
import { useDatasets } from '@/context/DatasetContext'
import { useApiQuery } from '@/hooks/useApiQuery'
import { api, describeError, type ApiErrorInfo } from '@/lib/api'
import type { Assumptions, DetectionRules } from '@/types/analytics'

function NumField({ id, label, value, onChange, step = 'any', allowEmpty }: { id: string; label: string; value: number | null; onChange: (v: number | null) => void; step?: string; allowEmpty?: boolean }) {
  const [text, setText] = useState(value === null ? '' : String(value))
  const [prev, setPrev] = useState(value)
  // Sync when the value changes from outside (load / reset), without fighting what the user is typing.
  if (!Object.is(prev, value)) {
    setPrev(value)
    const matches = value === null ? text.trim() === '' : Object.is(Number(text), value)
    if (!matches && !Number.isNaN(value)) setText(value === null ? '' : String(value))
  }
  return (
    <label htmlFor={id} className="flex flex-col gap-1.5 text-sm font-semibold">
      {label}
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        step={step}
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          if (e.target.value.trim() === '') onChange(allowEmpty ? null : Number.NaN)
          else onChange(Number(e.target.value))
        }}
      />
    </label>
  )
}

const RULE_KEYS: (keyof DetectionRules)[] = [
  'recent_window_days',
  'baseline_window_days',
  'surplus_ratio',
  'high_surplus_ratio',
  'shortage_ratio',
  'severe_shortage_ratio',
  'crash_drop_pct',
  'wastage_storage_share',
]

function AssumptionsForm({ initial }: { initial: Assumptions }) {
  const { t } = useTranslation()
  const { refresh } = useDatasets()
  const [a, setA] = useState<Assumptions>(initial)
  const [demandCrop, setDemandCrop] = useState<CropId>('tomato')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<ApiErrorInfo | null>(null)
  const update = (fn: (draft: Assumptions) => void) => {
    setSaved(false)
    setA((prev) => {
      const next = structuredClone(prev)
      fn(next)
      return next
    })
  }
  const run = async (fn: () => Promise<Assumptions>) => {
    setBusy(true)
    setError(null)
    setSaved(false)
    try {
      setA(await fn())
      setSaved(true)
      await refresh() // re-run analytics everywhere with the new assumptions
    } catch (e) {
      setError(describeError(e))
    } finally {
      setBusy(false)
    }
  }
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    void run(() => api.saveSettings(a))
  }
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <fieldset className="flex flex-col gap-3 rounded-xl border bg-white/60 p-4">
          <legend className="px-1 font-bold">{t('settings.transportTitle')}</legend>
          <NumField id="s-rate" label={t('settings.rate')} value={a.transport.rate_per_qtl_per_km} onChange={(v) => update((d) => void (d.transport.rate_per_qtl_per_km = v ?? Number.NaN))} />
          <NumField id="s-handling" label={t('settings.handling')} value={a.transport.handling_per_qtl} onChange={(v) => update((d) => void (d.transport.handling_per_qtl = v ?? Number.NaN))} />
          <NumField id="s-road" label={t('settings.roadFactor')} value={a.transport.road_factor} onChange={(v) => update((d) => void (d.transport.road_factor = v ?? Number.NaN))} />
        </fieldset>
        <fieldset className="flex flex-col gap-3 rounded-xl border bg-white/60 p-4">
          <legend className="px-1 font-bold">{t('settings.storageTitle')}</legend>
          {MARKET_IDS.map((m) => (
            <NumField key={m} id={`s-st-${m}`} label={t(`markets.${m}`)} value={a.markets[m].storage_capacity_qtl} onChange={(v) => update((d) => void (d.markets[m].storage_capacity_qtl = v ?? Number.NaN))} />
          ))}
          <details className="mt-2 rounded-xl border bg-white/70 p-3">
            <summary className="cursor-pointer font-bold">{t('settings.shelfTitle')}</summary>
            <p className="text-muted-foreground mt-1 text-xs">{t('settings.shelfHint')}</p>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              {CROP_IDS.map((c) => (
                <NumField key={c} id={`s-sh-${c}`} step="1" label={t(`crops.${c}`)} value={a.crops[c].shelf_life_days} onChange={(v) => update((d) => void (d.crops[c].shelf_life_days = v ?? Number.NaN))} />
              ))}
            </div>
          </details>
        </fieldset>
      </div>
      <fieldset className="rounded-xl border bg-white/60 p-4">
        <legend className="px-1 font-bold">{t('settings.demandTitle')}</legend>
        <p className="text-muted-foreground mb-3 text-sm">{t('settings.demandHint')}</p>
        <label htmlFor="s-demand-crop" className="mb-3 flex max-w-sm flex-col gap-1.5 text-sm font-semibold">
          {t('settings.demandCrop')}
          <NativeSelect id="s-demand-crop" value={demandCrop} onChange={(e) => setDemandCrop(e.target.value as CropId)}>
            {CROP_IDS.map((c) => (
              <option key={c} value={c}>
                {t(`crops.${c}`)}
              </option>
            ))}
          </NativeSelect>
        </label>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MARKET_IDS.map((m) => (
            <NumField
              key={`${demandCrop}:${m}`}
              id={`s-dm-${demandCrop}-${m}`}
              allowEmpty
              label={`${t(`crops.${demandCrop}`)} · ${t(`markets.${m}`)}`}
              value={a.demand_qtl_per_day[`${demandCrop}:${m}`] ?? null}
              onChange={(v) => update((d) => void (d.demand_qtl_per_day[`${demandCrop}:${m}`] = v))}
            />
          ))}
        </div>
      </fieldset>
      <fieldset className="rounded-xl border bg-white/60 p-4">
        <legend className="px-1 font-bold">{t('settings.rulesTitle')}</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {RULE_KEYS.map((k) => (
            <NumField key={k} id={`s-r-${k}`} label={t(`settings.rules.${k}`)} value={a.detection[k]} onChange={(v) => update((d) => void (d.detection[k] = v ?? Number.NaN))} />
          ))}
          <NumField id="s-flex" label={t('settings.flexibility')} value={a.simulation.default_price_flexibility} onChange={(v) => update((d) => void (d.simulation.default_price_flexibility = v ?? Number.NaN))} />
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="lg" disabled={busy}>
          <Save /> {busy ? t('settings.saving') : t('settings.save')}
        </Button>
        <Button type="button" variant="outline" size="lg" disabled={busy} onClick={() => void run(api.resetSettings)}>
          <RotateCcw /> {t('settings.reset')}
        </Button>
        {saved && (
          <span role="status" className="flex items-center gap-2 font-semibold text-emerald-800">
            <CheckCircle2 className="size-5" aria-hidden /> {t('settings.saved')}
          </span>
        )}
      </div>
      {error && <ApiErrorView error={error} />}
    </form>
  )
}

export function SettingsPage() {
  const { t } = useTranslation()
  const q = useApiQuery(api.settings, [])
  return (
    <div className="flex flex-col gap-6">
      <PageHeader navKey="settings" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Section icon={<Globe className="size-5" />} title={t('settings.languageTitle')} subtitle={t('settings.languageDescription')}>
          <LanguageSwitcher tone="light" size="lg" />
        </Section>
        <Section title={t('settings.modeTitle')} subtitle={t('settings.modeDescription')}>
          <ModeSwitcher tone="light" size="lg" />
        </Section>
      </div>
      <Section icon={<SlidersHorizontal className="size-5" />} title={t('settings.assumptionsTitle')} subtitle={t('settings.assumptionsDescription')}>
        <QueryView q={q}>{(a) => <AssumptionsForm initial={a} />}</QueryView>
      </Section>
      <div className="grid gap-6 lg:grid-cols-2">
        <SystemStatusCard />
        <Section title={t('settings.configTitle')} subtitle={t('settings.configDescription')}>
          <dl className="grid gap-4 text-base sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground text-sm">{t('settings.apiBaseUrl')}</dt>
              <dd className="mt-1 font-mono text-sm break-all">{env.apiBaseUrl}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-sm">{t('settings.unitLabel')}</dt>
              <dd className="mt-1 font-semibold">
                {t('units.quintal')} ({t('units.quintalExplained')}), {t('units.currency')}
              </dd>
            </div>
          </dl>
        </Section>
      </div>
    </div>
  )
}
