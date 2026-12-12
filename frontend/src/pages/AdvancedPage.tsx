import { useState } from 'react'
import { Activity, BarChart3, CalendarRange, Map, ScatterChart } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { GroupedBars, PriceArrivalScatter } from '@/components/charts/Charts'
import { MarketMap } from '@/components/charts/MarketMap'
import { CropPicker } from '@/components/common/CropPicker'
import { DataGate } from '@/components/common/DataGate'
import { PageHeader } from '@/components/common/PageHeader'
import { ProvenanceLegend } from '@/components/common/ProvenanceLegend'
import { QueryView } from '@/components/common/QueryView'
import { Section } from '@/components/common/Section'
import { SystemStatusCard } from '@/components/common/SystemStatusCard'
import { Table, Td, Th, num } from '@/components/ui/table'
import { MARKET_COLORS, type CropId } from '@/config/catalog'
import { useApiQuery } from '@/hooks/useApiQuery'
import { api } from '@/lib/api'
import { formatCurrency, formatNumber } from '@/lib/format'
import type { ModelId } from '@/types/analytics'

const MODEL_ORDER: ModelId[] = ['naive', 'seasonal_naive', 'moving_average', 'arima', 'random_forest']

function Content({ version }: { version: number }) {
  const { t } = useTranslation()
  const [crop, setCrop] = useState<CropId>('tomato')
  const q = useApiQuery(() => api.analytics(crop), [crop, version])
  const intel = useApiQuery(() => api.intelligence(crop), [crop, version])
  const months = t('advanced.months', { returnObjects: true }) as string[]
  const mk = (m: string) => t(`markets.${m}` as 'markets.hubballi')
  return (
    <>
      <CropPicker value={crop} onChange={setCrop} />
      <QueryView q={q} slow>
        {(d) => (
          <>
            <Section icon={<Activity className="size-5" />} title={t('advanced.statsTitle')} subtitle={t('advanced.volatilityHelp')}>
              <Table>
                <thead>
                  <tr>
                    <Th>{t('advanced.stats.market')}</Th>
                    <Th className={num}>{t('advanced.stats.mean')}</Th>
                    <Th className={num}>{t('advanced.stats.range')}</Th>
                    <Th className={num}>{t('advanced.stats.volatility')}</Th>
                    <Th className={num}>{t('advanced.stats.cv')}</Th>
                    <Th className={num}>{t('advanced.stats.correlation')}</Th>
                    <Th className={num}>{t('advanced.stats.sensitivity')}</Th>
                    <Th className={num}>{t('advanced.stats.days')}</Th>
                  </tr>
                </thead>
                <tbody>
                  {d.markets.map((m) => (
                    <tr key={m.market}>
                      <Td className="font-semibold">{mk(m.market)}</Td>
                      <Td className={num}>{formatCurrency(m.mean_price_90d)}</Td>
                      <Td className={num}>
                        {formatCurrency(m.min_price_90d)} – {formatCurrency(m.max_price_90d)}
                      </Td>
                      <Td className={num}>{m.volatility_pct === null ? '—' : `${formatNumber(m.volatility_pct, 2)}%`}</Td>
                      <Td className={num}>{formatNumber(m.cv_90d_pct, 1)}%</Td>
                      <Td className={num}>{m.price_arrival_correlation === null ? '—' : formatNumber(m.price_arrival_correlation, 2)}</Td>
                      <Td className={num}>
                        {formatNumber(m.price_flexibility.value, 2)}{' '}
                        <span className="text-muted-foreground text-xs">
                          ({m.price_flexibility.source === 'estimated' ? t('advanced.estimated') : t('advanced.assumed')})
                        </span>
                      </Td>
                      <Td className={num}>{formatNumber(m.days, 0)}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Section>
            <div className="grid gap-6 lg:grid-cols-2">
              <Section icon={<BarChart3 className="size-5" />} title={t('advanced.modelsTitle')}>
                <GroupedBars
                  label={t('advanced.modelsTitle')}
                  data={MODEL_ORDER.map((id) => ({
                    name: t(`prediction.models.${id}`),
                    ...Object.fromEntries(d.markets.map((m) => [m.market, m.models?.find((x) => x.id === id)?.mae ?? null])),
                  }))}
                  bars={d.markets.map((m) => ({ key: m.market, name: mk(m.market), color: MARKET_COLORS[m.market] }))}
                  format={(v) => `₹${formatNumber(v, 0)}`}
                  height={300}
                />
              </Section>
              <Section icon={<ScatterChart className="size-5" />} title={t('advanced.scatterTitle')}>
                <PriceArrivalScatter label={t('advanced.scatterTitle')} series={d.markets.map((m) => ({ market: m.market, points: m.scatter }))} />
              </Section>
            </div>
            <Section icon={<CalendarRange className="size-5" />} title={t('advanced.seasonTitle')}>
              <GroupedBars
                label={t('advanced.seasonTitle')}
                data={months
                  .map((name, i) => ({ name, ...Object.fromEntries(d.markets.map((m) => [m.market, m.monthly_avg_price[String(i + 1)] ?? null])) }))
                  .filter((row) => d.markets.some((m) => row[m.market as keyof typeof row] !== null))}
                bars={d.markets.map((m) => ({ key: m.market, name: mk(m.market), color: MARKET_COLORS[m.market] }))}
                format={(v) => `₹${formatNumber(v, 0)}`}
              />
            </Section>
          </>
        )}
      </QueryView>
      <div className="grid gap-6 lg:grid-cols-5">
        <Section className="lg:col-span-3" icon={<Map className="size-5" />} title={t('advanced.mapTitle')} subtitle={t('advanced.mapText')}>
          <QueryView q={intel} slow>
            {(d) => <MarketMap rows={d.rows} />}
          </QueryView>
        </Section>
        <div className="flex flex-col gap-6 lg:col-span-2">
          <ProvenanceLegend />
        </div>
      </div>
    </>
  )
}

export function AdvancedPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader navKey="advanced" />
      <DataGate>{(_, v) => <Content version={v} />}</DataGate>
      <SystemStatusCard />
    </div>
  )
}
