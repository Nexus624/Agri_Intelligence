import { useSearchParams } from 'react-router-dom'
import { AlertTriangle, Calculator, CheckCircle2, Info, Store, Trophy } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { GroupedBars } from '@/components/charts/Charts'
import { DataGate } from '@/components/common/DataGate'
import { DataProvenanceBadge } from '@/components/common/DataProvenanceBadge'
import { PageHeader } from '@/components/common/PageHeader'
import { QueryView } from '@/components/common/QueryView'
import { Section } from '@/components/common/Section'
import { SellForm } from '@/components/common/SellForm'
import { StatusBadge } from '@/components/common/Badges'
import { EmptyState } from '@/components/common/StateViews'
import { Table, Td, Th, num } from '@/components/ui/table'
import { useMode } from '@/context/ModeContext'
import { useApiQuery } from '@/hooks/useApiQuery'
import { api } from '@/lib/api'
import { formatCurrency, formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import { sellRequestFromParams, sellRequestToParams, type SellRequest } from '@/lib/validation'
import type { RecommendationResponse } from '@/types/analytics'

/** Comparison table + explanation for a ranked recommendation (also used by Reports/What-if). */
export function RecommendationView({ r, simulated }: { r: RecommendationResponse; simulated?: boolean }) {
  const { t } = useTranslation()
  const { isAdvanced } = useMode()
  const best = r.markets[0]
  const ex = r.explanation
  const highest = r.markets.find((m) => m.market === ex.highest_price_market)!
  const kind = simulated ? 'simulated' : best.expected_price.source === 'forecast' ? 'forecast' : 'observed'
  const mk = (m: string) => t(`markets.${m}` as 'markets.hubballi')
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-5">
        <Section className="lg:col-span-2" icon={<Trophy className="size-5" />} title={t('bestMarket.resultTitle')} actions={<DataProvenanceBadge kind={kind} />}>
          <div className="rounded-2xl bg-emerald-600 p-5 text-white">
            <div className="text-2xl font-extrabold sm:text-3xl">{t('bestMarket.sellIn', { market: mk(best.market) })}</div>
            <div className="mt-2 text-lg">{t('bestMarket.keep', { amount: formatCurrency(best.net_revenue) })}</div>
            {best.net_revenue_low !== null && best.net_revenue_high !== null && (
              <div className="mt-1 text-sm opacity-90">
                {t('bestMarket.table.netRange')}: {formatCurrency(best.net_revenue_low)} – {formatCurrency(best.net_revenue_high)}
              </div>
            )}
          </div>
          <h3 className="mt-4 mb-2 flex items-center gap-2 font-semibold">
            <Info className="text-primary size-4" aria-hidden /> {t('bestMarket.why')}
          </h3>
          <ul className="flex flex-col gap-2 text-base">
            <li className="flex gap-2">
              <CheckCircle2 className="mt-1 size-4 shrink-0 text-emerald-600" aria-hidden />
              {ex.highest_price_is_recommended
                ? t('bestMarket.whyHighestToo', { market: mk(best.market) })
                : t('bestMarket.whyNotHighest', {
                    highest: mk(highest.market),
                    market: mk(best.market),
                    diff: formatCurrency(ex.price_difference_vs_highest),
                    extra: formatCurrency(ex.transport_saving_vs_highest),
                  })}
            </li>
            {ex.runner_up && ex.net_advantage !== null && (
              <li className="flex gap-2">
                <CheckCircle2 className="mt-1 size-4 shrink-0 text-emerald-600" aria-hidden />
                {t('bestMarket.advantage', { amount: formatCurrency(ex.net_advantage), runner: mk(ex.runner_up) })}
              </li>
            )}
            {ex.uncertain && (
              <li className="flex gap-2 text-amber-900">
                <AlertTriangle className="mt-1 size-4 shrink-0" aria-hidden /> {t('bestMarket.uncertain')}
              </li>
            )}
            {r.markets
              .filter((m) => m.large_quantity)
              .map((m) => (
                <li key={`lq-${m.market}`} className="flex gap-2 text-amber-900">
                  <AlertTriangle className="mt-1 size-4 shrink-0" aria-hidden /> {t('bestMarket.largeQty', { market: mk(m.market) })}
                </li>
              ))}
            {best.market_status === 'surplus' && (
              <li className="flex gap-2 text-amber-900">
                <AlertTriangle className="mt-1 size-4 shrink-0" aria-hidden /> {t('bestMarket.surplusWarning', { market: mk(best.market) })}
              </li>
            )}
          </ul>
        </Section>
        <Section className="lg:col-span-3" icon={<Calculator className="size-5" />} title={t('bestMarket.table.net')} subtitle={t('bestMarket.formula')}>
          <GroupedBars
            label={t('bestMarket.table.net')}
            data={r.markets.map((m) => ({ name: mk(m.market), gross: m.gross_revenue, net: m.net_revenue }))}
            bars={[
              { key: 'gross', name: t('bestMarket.table.gross'), color: '#94a3b8' },
              { key: 'net', name: t('bestMarket.table.net'), color: '#0f9d6b' },
            ]}
            format={(v) => formatCurrency(v)}
            height={240}
          />
        </Section>
      </div>
      <Section icon={<Store className="size-5" />} title={t('bestMarket.formTitle')}>
        <Table>
          <thead>
            <tr>
              <Th>{t('bestMarket.table.rank')}</Th>
              <Th>{t('bestMarket.table.market')}</Th>
              <Th className={num}>{t('bestMarket.table.price')}</Th>
              <Th className={num}>{t('bestMarket.table.distance')}</Th>
              <Th className={num}>{t('bestMarket.table.transport')}</Th>
              <Th className={num}>{t('bestMarket.table.gross')}</Th>
              <Th className={num}>{t('bestMarket.table.transportTotal')}</Th>
              <Th className={num}>{t('bestMarket.table.net')}</Th>
              {isAdvanced && <Th className={num}>{t('bestMarket.table.netRange')}</Th>}
              {isAdvanced && <Th>{t('supplyDemand.table.status')}</Th>}
            </tr>
          </thead>
          <tbody>
            {r.markets.map((m) => (
              <tr key={m.market} className={cn(m.rank === 1 && 'bg-emerald-50 font-semibold')}>
                <Td>{m.rank}</Td>
                <Td>
                  {mk(m.market)}
                  {m.rank === 1 && <span className="bg-primary text-primary-foreground ml-2 rounded-full px-2 py-0.5 text-xs">{t('bestMarket.table.best')}</span>}
                </Td>
                <Td className={num}>
                  {formatCurrency(m.expected_price.price)}
                  <div className="text-muted-foreground text-xs font-normal">
                    {simulated ? t('provenance.simulated.label') : m.expected_price.source === 'forecast' ? t('bestMarket.priceForecast') : t('bestMarket.priceToday')}
                  </div>
                </Td>
                <Td className={num}>
                  {formatNumber(m.road_km, 0)} {t('units.km')}
                </Td>
                <Td className={num}>{formatCurrency(m.transport_cost_per_qtl)}</Td>
                <Td className={num}>{formatCurrency(m.gross_revenue)}</Td>
                <Td className={num}>− {formatCurrency(m.transport_total)}</Td>
                <Td className={num}>{formatCurrency(m.net_revenue)}</Td>
                {isAdvanced && (
                  <Td className={num}>
                    {m.net_revenue_low !== null && m.net_revenue_high !== null
                      ? `${formatCurrency(m.net_revenue_low)} – ${formatCurrency(m.net_revenue_high)}`
                      : '—'}
                  </Td>
                )}
                {isAdvanced && <Td>{m.market_status ? <StatusBadge status={m.market_status} /> : '—'}</Td>}
              </tr>
            ))}
          </tbody>
        </Table>
        <p className="text-muted-foreground mt-3 text-sm">
          {t('bestMarket.assumptions', {
            handling: formatNumber(r.transport_assumptions.handling_per_qtl),
            rate: formatNumber(r.transport_assumptions.rate_per_qtl_per_km),
            factor: formatNumber(r.transport_assumptions.road_factor),
          })}
        </p>
      </Section>
    </div>
  )
}

function Result({ req, version }: { req: SellRequest; version: number }) {
  const q = useApiQuery(
    () => api.recommend({ commodity: req.crop, quantity_qtl: req.quantity, origin: req.market, sell_in_days: req.days }),
    [req.crop, req.quantity, req.market, req.days, version],
  )
  return <QueryView q={q} slow>{(r) => <RecommendationView r={r} />}</QueryView>
}

export function BestMarketPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const req = sellRequestFromParams(params)
  return (
    <div className="flex flex-col gap-6">
      <PageHeader navKey="bestMarket" />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <div>
          <SellForm key={req ? sellRequestToParams(req) : 'empty'} initial={req} onSubmitted={(r) => setParams(sellRequestToParams(r))} />
        </div>
        <DataGate>
          {(_, v) =>
            req ? (
              <Result req={req} version={v} />
            ) : (
              <div className="glass rounded-2xl p-2">
                <EmptyState farmer title={t('bestMarket.noRequestTitle')} description={t('bestMarket.noRequestDescription')} />
              </div>
            )
          }
        </DataGate>
      </div>
    </div>
  )
}
