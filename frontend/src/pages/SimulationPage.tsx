import { useState, type FormEvent } from 'react'
import { FlaskConical, Play, RotateCcw, Sigma } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { GroupedBars } from '@/components/charts/Charts'
import { AlertCard } from '@/components/common/AlertCard'
import { ApiErrorView } from '@/components/common/ApiErrorView'
import { ChangeText, StatusBadge } from '@/components/common/Badges'
import { CropPicker } from '@/components/common/CropPicker'
import { DataGate } from '@/components/common/DataGate'
import { DataProvenanceBadge } from '@/components/common/DataProvenanceBadge'
import { PageHeader } from '@/components/common/PageHeader'
import { Section } from '@/components/common/Section'
import { LoadingState } from '@/components/common/StateViews'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Table, Td, Th, num } from '@/components/ui/table'
import { LOCATION_IDS, MARKET_IDS, SELL_DAY_OPTIONS, type CropId, type LocationId, type MarketId } from '@/config/catalog'
import { useMode } from '@/context/ModeContext'
import { api, describeError, type ApiErrorInfo } from '@/lib/api'
import { formatCurrency, formatNumber } from '@/lib/format'
import { loadPreferences } from '@/lib/preferences'
import { cn } from '@/lib/utils'
import { validateQuantity, parseQuantity, type FieldError } from '@/lib/validation'
import type { SimulationResponse } from '@/types/analytics'

function PercentSlider({ id, label, value, min, max, onChange }: { id: string; label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-base font-semibold">
          {label}
        </label>
        <output htmlFor={id} className={cn('rounded-lg px-2 py-0.5 font-bold tabular-nums', value > 0 ? 'bg-emerald-100 text-emerald-800' : value < 0 ? 'bg-red-100 text-red-800' : 'bg-slate-100')}>
          {value > 0 ? '+' : ''}
          {value}%
        </output>
      </div>
      <input id={id} type="range" min={min} max={max} step={5} value={value} onChange={(e) => onChange(Number(e.target.value))} className="accent-primary h-8 w-full cursor-pointer" />
    </div>
  )
}

interface Scenario {
  arrival: number
  demand: number
  storage: number
  transport: number
  applyTo: 'all' | MarketId
}
const ZERO: Scenario = { arrival: 0, demand: 0, storage: 0, transport: 0, applyTo: 'all' }

function Results({ r }: { r: SimulationResponse }) {
  const { t } = useTranslation()
  const { isAdvanced } = useMode()
  const orig = r.recommendation.original
  const sim = r.recommendation.simulated
  const netOf = (rec: typeof orig, m: MarketId) => rec.markets.find((x) => x.market === m)?.net_revenue ?? 0
  const mk = (m: string) => t(`markets.${m}` as 'markets.hubballi')
  return (
    <div className="flex flex-col gap-6">
      <div role="note" className="rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50/95 px-4 py-3 text-center font-bold tracking-wide text-amber-900">
        {t('simulation.label')}
      </div>
      <div className={cn('rounded-2xl p-5 text-lg font-semibold', r.recommendation.changed ? 'bg-amber-400 text-amber-950' : 'bg-emerald-600 text-white')}>
        {r.recommendation.changed
          ? t('simulation.recommendationChanged', { from: mk(orig.explanation.recommended), to: mk(sim.explanation.recommended) })
          : t('simulation.recommendationSame', { market: mk(sim.explanation.recommended) })}
      </div>
      <Section icon={<FlaskConical className="size-5" />} title={t('simulation.resultTitle')} actions={<DataProvenanceBadge kind="simulated" />}>
        <Table>
          <thead>
            <tr>
              <Th>{t('simulation.table.market')}</Th>
              <Th className={num}>
                {t('simulation.table.price')} · {t('simulation.original')}
              </Th>
              <Th className={num}>
                {t('simulation.table.price')} · {t('simulation.simulated')}
              </Th>
              <Th className={num}>{t('simulation.table.priceChange')}</Th>
              <Th className={num}>{t('simulation.table.ratio')}</Th>
              <Th>{t('simulation.table.status')}</Th>
              <Th className={num}>{t('simulation.table.net')}</Th>
            </tr>
          </thead>
          <tbody>
            {r.markets.map((m) => (
              <tr key={m.market}>
                <Td className="font-semibold">
                  {mk(m.market)}
                  {m.affected && r.scenario.apply_to !== 'all' && <span className="ml-1 text-xs font-normal text-amber-700">({t('simulation.affected')})</span>}
                </Td>
                <Td className={num}>{formatCurrency(m.original.expected_price.price)}</Td>
                <Td className={num}>{formatCurrency(m.simulated.expected_price.price)}</Td>
                <Td className={num}>
                  <ChangeText pct={m.price_change_pct} />
                </Td>
                <Td className={num}>
                  {m.original.ratio === null ? '—' : formatNumber(m.original.ratio, 2)} → {m.simulated.ratio === null ? '—' : formatNumber(m.simulated.ratio, 2)}
                </Td>
                <Td>
                  <div className="flex flex-wrap items-center gap-1">
                    <StatusBadge status={m.original.status} /> <span aria-hidden>→</span> <StatusBadge status={m.simulated.status} />
                  </div>
                </Td>
                <Td className={num}>
                  {formatCurrency(netOf(orig, m.market))}
                  <div className="text-xs font-semibold">→ {formatCurrency(netOf(sim, m.market))}</div>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Section>
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={t('simulation.table.net')} subtitle={t('bestMarket.formula')}>
          <GroupedBars
            label={t('simulation.table.net')}
            data={r.markets.map((m) => ({ name: mk(m.market), original: netOf(orig, m.market), simulated: netOf(sim, m.market) }))}
            bars={[
              { key: 'original', name: t('simulation.original'), color: '#94a3b8' },
              { key: 'simulated', name: t('simulation.simulated'), color: '#d97706' },
            ]}
            format={(v) => formatCurrency(v)}
          />
        </Section>
        <Section title={t('simulation.newAlerts')}>
          {r.alerts.simulated.length ? (
            <div className="flex flex-col gap-2">
              {r.alerts.simulated.map((a) => (
                <AlertCard key={`${a.type}-${a.market}`} alert={{ ...a, id: `${a.type}-${a.market}`, rank: 0 }} compact showRule={isAdvanced} />
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground">{t('simulation.noAlerts')}</p>
          )}
        </Section>
      </div>
      <Section icon={<Sigma className="size-5" />} title={t('simulation.methodTitle')} subtitle={t('simulation.method')}>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
          {r.markets.map((m) => (
            <li key={m.market}>
              {t(m.price_flexibility.source === 'estimated' ? 'simulation.sensitivity.estimated' : 'simulation.sensitivity.assumption', {
                market: mk(m.market),
                value: formatNumber(m.price_flexibility.value, 2),
              })}
            </li>
          ))}
        </ul>
      </Section>
    </div>
  )
}

function Content() {
  const { t } = useTranslation()
  const prefs = loadPreferences()
  const [crop, setCrop] = useState<CropId>(prefs.crops[0] ?? 'tomato')
  const [s, setS] = useState<Scenario>(ZERO)
  const [quantity, setQuantity] = useState(String(prefs.usualQuantity ?? 20))
  const [origin, setOrigin] = useState<LocationId>(prefs.homeMarket ?? 'hubballi')
  const [days, setDays] = useState(0)
  const [qtyErr, setQtyErr] = useState<FieldError | undefined>()
  const [result, setResult] = useState<SimulationResponse | null>(null)
  const [error, setError] = useState<ApiErrorInfo | null>(null)
  const [busy, setBusy] = useState(false)

  const run = async (scenario: Scenario) => {
    const err = validateQuantity(quantity, { required: true })
    setQtyErr(err)
    if (err) return
    setBusy(true)
    setError(null)
    try {
      setResult(
        await api.simulate({
          commodity: crop,
          arrival_change_pct: scenario.arrival,
          demand_change_pct: scenario.demand,
          storage_change_pct: scenario.storage,
          transport_change_pct: scenario.transport,
          apply_to: scenario.applyTo,
          quantity_qtl: parseQuantity(quantity),
          origin,
          sell_in_days: days,
        }),
      )
    } catch (e) {
      setError(describeError(e))
      setResult(null)
    } finally {
      setBusy(false)
    }
  }
  const preset = (p: Scenario) => {
    setS(p)
    void run(p)
  }
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    void run(s)
  }
  const set = (k: keyof Scenario) => (v: number) => setS((x) => ({ ...x, [k]: v }))

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
      <form onSubmit={onSubmit} noValidate className="glass flex flex-col gap-5 self-start rounded-2xl p-5">
        <CropPicker value={crop} onChange={setCrop} size="sm" />
        <div>
          <h2 className="mb-2 text-sm font-semibold">{t('simulation.presetsTitle')}</h2>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => preset({ ...ZERO, arrival: 30 })}>
              {t('simulation.presets.arrivals30')}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => preset({ ...ZERO, demand: 20 })}>
              {t('simulation.presets.demand20')}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setS(ZERO)}>
              <RotateCcw /> {t('simulation.presets.reset')}
            </Button>
          </div>
        </div>
        <PercentSlider id="sim-arrival" label={t('simulation.controls.arrival')} value={s.arrival} min={-50} max={100} onChange={set('arrival')} />
        <PercentSlider id="sim-demand" label={t('simulation.controls.demand')} value={s.demand} min={-50} max={100} onChange={set('demand')} />
        <PercentSlider id="sim-storage" label={t('simulation.controls.storage')} value={s.storage} min={-50} max={200} onChange={set('storage')} />
        <PercentSlider id="sim-transport" label={t('simulation.controls.transport')} value={s.transport} min={-50} max={100} onChange={set('transport')} />
        <FormField id="sim-apply" label={t('simulation.controls.applyTo')}>
          {(aria) => (
            <NativeSelect {...aria} value={s.applyTo} onChange={(e) => setS((x) => ({ ...x, applyTo: e.target.value as Scenario['applyTo'] }))}>
              <option value="all">{t('simulation.controls.allMarkets')}</option>
              {MARKET_IDS.map((m) => (
                <option key={m} value={m}>
                  {t(`markets.${m}`)}
                </option>
              ))}
            </NativeSelect>
          )}
        </FormField>
        <FormField id="sim-qty" label={t('sellForm.quantity')} hint={t('sellForm.quantityHint')} error={qtyErr ? t(qtyErr.key, qtyErr.params ?? {}) : undefined}>
          {(aria) => <Input {...aria} inputMode="decimal" value={quantity} onChange={(e) => setQuantity(e.target.value)} />}
        </FormField>
        <FormField id="sim-origin" label={t('sellForm.market')}>
          {(aria) => (
            <NativeSelect {...aria} value={origin} onChange={(e) => setOrigin(e.target.value as LocationId)}>
              {LOCATION_IDS.map((l) => (
                <option key={l} value={l}>
                  {t(`locations.${l}`)}
                </option>
              ))}
            </NativeSelect>
          )}
        </FormField>
        <FormField id="sim-days" label={t('sellForm.when')}>
          {(aria) => (
            <NativeSelect {...aria} value={String(days)} onChange={(e) => setDays(Number(e.target.value))}>
              {SELL_DAY_OPTIONS.map((d) => (
                <option key={d} value={d}>
                  {d === 0 ? t('sellForm.today') : t('sellForm.inDays', { count: d })}
                </option>
              ))}
            </NativeSelect>
          )}
        </FormField>
        <Button type="submit" size="xl" disabled={busy}>
          <Play /> {t('simulation.controls.run')}
        </Button>
      </form>
      <div className="min-w-0">
        {busy ? (
          <LoadingState className="glass rounded-2xl" title={t('common.calculating')} />
        ) : error ? (
          <ApiErrorView error={error} onRetry={() => void run(s)} className="glass" />
        ) : result ? (
          <Results r={result} />
        ) : (
          <div className="glass text-muted-foreground rounded-2xl p-6 text-base">{t('simulation.method')}</div>
        )}
      </div>
    </div>
  )
}

export function SimulationPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader navKey="simulation" />
      <DataGate>{() => <Content />}</DataGate>
    </div>
  )
}
