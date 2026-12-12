import { useState } from 'react'
import { Info, LineChart, ListChecks, Scale } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PriceForecastChart } from '@/components/charts/Charts'
import { ChangeText } from '@/components/common/Badges'
import { CropPicker, MarketPicker } from '@/components/common/CropPicker'
import { DataGate } from '@/components/common/DataGate'
import { DataProvenanceBadge } from '@/components/common/DataProvenanceBadge'
import { PageHeader } from '@/components/common/PageHeader'
import { QueryView } from '@/components/common/QueryView'
import { Section } from '@/components/common/Section'
import { Segmented } from '@/components/ui/segmented'
import { Table, Td, Th, num } from '@/components/ui/table'
import { MARKET_COLORS, type CropId, type MarketId } from '@/config/catalog'
import { useMode } from '@/context/ModeContext'
import { useApiQuery } from '@/hooks/useApiQuery'
import type { Language } from '@/i18n'
import { api } from '@/lib/api'
import { formatCurrency, formatDate, formatNumber } from '@/lib/format'
import { loadPreferences } from '@/lib/preferences'
import { cn } from '@/lib/utils'
import type { ForecastResponse } from '@/types/analytics'

const HORIZONS = [3, 7, 14] as const

function Explanation({ f }: { f: ForecastResponse }) {
  const { t } = useTranslation()
  const sel = f.models.find((m) => m.id === f.selected_model)
  const available = f.models.filter((m) => m.available).length
  return (
    <Section icon={<Info className="size-5" />} title={t('prediction.how.title')}>
      <ul className="flex list-disc flex-col gap-2 pl-5 text-base">
        <li>{t('prediction.how.data', { days: f.data_quality.days_used, crop: t(`crops.${f.commodity}`), market: t(`markets.${f.market}`) })}</li>
        <li>{t('prediction.how.tested', { count: available })}</li>
        <li>{t('prediction.how.chose', { model: t(`prediction.models.${f.selected_model}`) })}</li>
        <li>
          {sel && sel.beats_baseline
            ? t('prediction.how.beat', { pct: `${sel.mae_improvement_pct?.toFixed(1)}%` })
            : t('prediction.how.notBeat')}
        </li>
      </ul>
      <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3">
        <h3 className="font-semibold text-amber-900">{t('prediction.limitations.title')}</h3>
        <ul className="mt-1 flex list-disc flex-col gap-1 pl-5 text-sm text-amber-950">
          {f.limitations.map((l) => (
            <li key={l}>{t(`prediction.limitations.${l}`)}</li>
          ))}
        </ul>
      </div>
    </Section>
  )
}

function Accuracy({ f }: { f: ForecastResponse }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Language
  const e = f.evaluation
  return (
    <Section
      icon={<ListChecks className="size-5" />}
      title={t('prediction.accuracy.title')}
      subtitle={t('prediction.accuracy.testedOn', {
        points: e.test_points,
        windows: e.windows,
        horizon: e.horizon,
        from: formatDate(e.test_start, lang),
        to: formatDate(e.test_end, lang),
      })}
    >
      <Table>
        <thead>
          <tr>
            <Th>{t('prediction.accuracy.model')}</Th>
            <Th className={num}>{t('prediction.accuracy.mae')}</Th>
            <Th className={num}>{t('prediction.accuracy.rmse')}</Th>
            <Th className={num}>{t('prediction.accuracy.mape')}</Th>
            <Th className={num}>{t('prediction.accuracy.vsBaseline')}</Th>
          </tr>
        </thead>
        <tbody>
          {f.models.map((m) => (
            <tr key={m.id} className={cn(m.id === f.selected_model && 'bg-emerald-50')}>
              <Td>
                <span className="font-medium">{t(`prediction.models.${m.id}`)}</span>{' '}
                {m.is_baseline && <span className="text-muted-foreground text-xs">({t('prediction.accuracy.baseline')})</span>}
                {m.id === f.selected_model && (
                  <span className="bg-primary text-primary-foreground ml-1 rounded-full px-2 py-0.5 text-xs font-bold">{t('prediction.accuracy.used')}</span>
                )}
              </Td>
              {m.available ? (
                <>
                  <Td className={num}>{formatNumber(m.mae ?? 0, 1)}</Td>
                  <Td className={num}>{formatNumber(m.rmse ?? 0, 1)}</Td>
                  <Td className={num}>{formatNumber(m.mape ?? 0, 1)}%</Td>
                  <Td className={num}>{m.is_baseline ? '—' : <ChangeText pct={m.mae_improvement_pct} />}</Td>
                </>
              ) : (
                <Td colSpan={4} className="text-muted-foreground">
                  {t('prediction.accuracy.unavailable')}
                </Td>
              )}
            </tr>
          ))}
        </tbody>
      </Table>
      <p className="text-muted-foreground mt-3 text-sm">
        {t('prediction.accuracy.maeHelp')} {t('prediction.accuracy.rmseHelp')}
      </p>
    </Section>
  )
}

function Content({ version }: { version: number }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Language
  const { isAdvanced } = useMode()
  const prefs = loadPreferences()
  const [crop, setCrop] = useState<CropId>(prefs.crops[0] ?? 'tomato')
  const [market, setMarket] = useState<MarketId>('hubballi')
  const [horizon, setHorizon] = useState<number>(7)
  const fc = useApiQuery(() => api.forecast(crop, market, horizon), [crop, market, horizon, version])
  const cmp = useApiQuery(() => api.compare(crop, horizon), [crop, horizon, version])

  return (
    <>
      <div className="glass flex flex-wrap items-center gap-3 rounded-2xl p-3">
        <CropPicker value={crop} onChange={setCrop} size="sm" />
        <MarketPicker value={market} onChange={setMarket} size="sm" />
        <Segmented
          label={t('pickers.horizon')}
          value={horizon}
          onChange={setHorizon}
          size="sm"
          options={HORIZONS.map((h) => ({ value: h, label: `${h} ${t('units.days')}` }))}
        />
      </div>
      <QueryView q={fc} slow>
        {(f) => {
          const end = f.forecast[f.forecast.length - 1]
          const change = (end.price / f.last_price - 1) * 100
          const hist = isAdvanced ? f.history : f.history.slice(-45)
          return (
            <>
              <div className="grid gap-6 lg:grid-cols-3">
                <Section
                  className="lg:col-span-2"
                  icon={<LineChart className="size-5" />}
                  title={`${t('prediction.chartTitle')} — ${t(`crops.${crop}`)}, ${t(`markets.${market}`)}`}
                  subtitle={t('prediction.startsAfter', { date: formatDate(f.last_observed_date, lang) })}
                  actions={
                    <>
                      <DataProvenanceBadge kind="observed" />
                      <DataProvenanceBadge kind="forecast" />
                    </>
                  }
                >
                  <PriceForecastChart history={hist} forecast={f.forecast} color={MARKET_COLORS[market]} />
                </Section>
                <Section title={t('prediction.summary.expected', { date: formatDate(end.date, lang) })} actions={<DataProvenanceBadge kind="forecast" />}>
                  <div className="text-4xl font-bold tabular-nums">{formatCurrency(end.price)}</div>
                  <div className="text-muted-foreground text-sm">{t('units.perQuintalShort')}</div>
                  <p className="mt-3 text-base">{t('prediction.summary.range', { low: formatCurrency(end.lower), high: formatCurrency(end.upper) })}</p>
                  <p className="mt-2 text-base">
                    <ChangeText pct={change} />{' '}
                    {t('prediction.summary.change', { price: formatCurrency(f.last_price) })}
                  </p>
                  <ul className="mt-4 flex flex-col gap-1 text-sm">
                    {f.forecast.map((p) => (
                      <li key={p.date} className="flex justify-between gap-2 border-b border-dashed py-1">
                        <span>{formatDate(p.date, lang)}</span>
                        <span className="tabular-nums">{formatCurrency(p.price)}</span>
                      </li>
                    ))}
                  </ul>
                </Section>
              </div>
              <div className={cn('grid gap-6', isAdvanced && 'lg:grid-cols-2')}>
                <Explanation f={f} />
                {isAdvanced && <Accuracy f={f} />}
              </div>
            </>
          )
        }}
      </QueryView>
      <Section icon={<Scale className="size-5" />} title={t('prediction.compare.title')} subtitle={t('prediction.compare.subtitle')} actions={<DataProvenanceBadge kind="forecast" />}>
        <QueryView q={cmp} slow>
          {(d) => (
            <Table>
              <thead>
                <tr>
                  <Th>{t('marketPrices.table.market')}</Th>
                  <Th className={num}>{t('prediction.compare.last')}</Th>
                  <Th className={num}>{t('prediction.compare.end', { date: d.markets[0]?.end ? formatDate(d.markets[0].end.date, lang) : '' })}</Th>
                  <Th className={num}>{t('prediction.compare.change')}</Th>
                  <Th className={num}>{t('prediction.compare.error')}</Th>
                  {isAdvanced && <Th>{t('prediction.accuracy.model')}</Th>}
                </tr>
              </thead>
              <tbody>
                {d.markets.map((m) =>
                  m.available && m.end ? (
                    <tr key={m.market}>
                      <Td className="font-semibold">{t(`markets.${m.market}`)}</Td>
                      <Td className={num}>{formatCurrency(m.last_price ?? 0)}</Td>
                      <Td className={num}>
                        {formatCurrency(m.end.price)}
                        <div className="text-muted-foreground text-xs">
                          {formatCurrency(m.end.lower)} – {formatCurrency(m.end.upper)}
                        </div>
                      </Td>
                      <Td className={num}>
                        <ChangeText pct={m.change_pct} />
                      </Td>
                      <Td className={num}>
                        ₹{formatNumber(m.mae ?? 0, 0)}
                        <div className="text-muted-foreground text-xs">
                          {t('prediction.accuracy.baseline')}: ₹{formatNumber(m.baseline_mae ?? 0, 0)}
                        </div>
                      </Td>
                      {isAdvanced && <Td>{m.selected_model ? t(`prediction.models.${m.selected_model}`) : '—'}</Td>}
                    </tr>
                  ) : (
                    <tr key={m.market}>
                      <Td className="font-semibold">{t(`markets.${m.market}`)}</Td>
                      <Td colSpan={isAdvanced ? 5 : 4} className="text-muted-foreground">
                        {t('prediction.compare.unavailable')}
                      </Td>
                    </tr>
                  ),
                )}
              </tbody>
            </Table>
          )}
        </QueryView>
      </Section>
    </>
  )
}

export function PricePredictionPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader navKey="pricePrediction" />
      <DataGate>{(_, v) => <Content version={v} />}</DataGate>
    </div>
  )
}
