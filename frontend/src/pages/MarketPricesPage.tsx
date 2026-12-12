import { useState } from 'react'
import { BarChart3, LineChart, Table2, Tag, Truck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { MarketLinesChart } from '@/components/charts/Charts'
import { ChangeText } from '@/components/common/Badges'
import { CropPicker } from '@/components/common/CropPicker'
import { DataGate } from '@/components/common/DataGate'
import { DataProvenanceBadge } from '@/components/common/DataProvenanceBadge'
import { MarketPriceCard, toMarketPrice } from '@/components/common/MarketPriceCard'
import { PageHeader } from '@/components/common/PageHeader'
import { QueryView } from '@/components/common/QueryView'
import { Section } from '@/components/common/Section'
import { ShareButton } from '@/components/common/ShareButton'
import { Segmented } from '@/components/ui/segmented'
import { Table, Td, Th, num } from '@/components/ui/table'
import type { CropId } from '@/config/catalog'
import { useMode } from '@/context/ModeContext'
import { useApiQuery } from '@/hooks/useApiQuery'
import type { Language } from '@/i18n'
import { api } from '@/lib/api'
import { formatCurrency, formatDate, formatNumber } from '@/lib/format'
import { loadPreferences } from '@/lib/preferences'

const PERIODS = [30, 90, 180, 365] as const

function Content({ version, synthetic }: { version: number; synthetic: boolean }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Language
  const { isAdvanced } = useMode()
  const [crop, setCrop] = useState<CropId>(() => loadPreferences().crops[0] ?? 'tomato')
  const [days, setDays] = useState<number>(90)
  const prices = useApiQuery(() => api.prices(crop), [crop, version])
  const history = useApiQuery(() => api.history(crop, days), [crop, days, version])

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <CropPicker value={crop} onChange={setCrop} />
        <Segmented
          label={t('pickers.period')}
          value={days}
          onChange={setDays}
          size="sm"
          className="bg-white/80"
          options={PERIODS.map((p) => ({ value: p, label: t('pickers.lastDays', { count: p }) }))}
        />
      </div>
      <Section icon={<Tag className="size-5" />} title={t('marketPrices.latestTitle')} actions={<DataProvenanceBadge kind="observed" />}>
        <QueryView q={prices}>
          {(d) => (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {d.prices.map((p) => (
                <MarketPriceCard key={p.market} data={toMarketPrice(p, synthetic)} />
              ))}
              {d.prices.length > 0 && (
                <div className="sm:col-span-2 xl:col-span-3">
                  <ShareButton crop={crop} prices={d.prices} />
                </div>
              )}
              {d.prices.length === 0 && <p className="text-muted-foreground">{t('marketPrices.noData')}</p>}
            </div>
          )}
        </QueryView>
      </Section>
      <Section icon={<LineChart className="size-5" />} title={t('marketPrices.historyTitle')} subtitle={t('marketPrices.historySubtitle')}>
        <QueryView q={history}>
          {(d) => <MarketLinesChart points={d.points} markets={d.markets} label={t('marketPrices.historyTitle')} />}
        </QueryView>
      </Section>
      <Section icon={<Truck className="size-5" />} title={t('marketPrices.arrivalsTitle')} subtitle={t('marketPrices.arrivalsSubtitle')}>
        <QueryView q={history}>
          {(d) => (
            <MarketLinesChart points={d.points} markets={d.markets} suffix="_arrival" valueFormat="qtl" label={t('marketPrices.arrivalsTitle')} height={isAdvanced ? 280 : 220} />
          )}
        </QueryView>
      </Section>
      <Section icon={isAdvanced ? <Table2 className="size-5" /> : <BarChart3 className="size-5" />} title={t('marketPrices.tableTitle')}>
        <QueryView q={prices}>
          {(d) => (
            <Table>
              <thead>
                <tr>
                  <Th>{t('marketPrices.table.market')}</Th>
                  <Th>{t('marketPrices.table.date')}</Th>
                  <Th className={num}>{t('marketPrices.table.price')}</Th>
                  <Th className={num}>{t('marketPrices.table.range')}</Th>
                  <Th className={num}>{t('marketPrices.table.avg7')}</Th>
                  <Th className={num}>{t('marketPrices.table.arrival')}</Th>
                  <Th className={num}>{t('marketPrices.table.change')}</Th>
                </tr>
              </thead>
              <tbody>
                {d.prices.map((p) => (
                  <tr key={p.market}>
                    <Td className="font-semibold">{t(`markets.${p.market}`)}</Td>
                    <Td>{formatDate(p.date, lang)}</Td>
                    <Td className={num}>{formatCurrency(p.modal_price)}</Td>
                    <Td className={num}>
                      {p.min_price && p.max_price ? `${formatCurrency(p.min_price)} – ${formatCurrency(p.max_price)}` : '—'}
                    </Td>
                    <Td className={num}>{formatCurrency(p.avg_7d)}</Td>
                    <Td className={num}>{p.arrival_qtl === null ? '—' : formatNumber(p.arrival_qtl, 0)}</Td>
                    <Td className={num}>
                      <ChangeText pct={p.previous_price ? (p.modal_price / p.previous_price - 1) * 100 : null} />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </QueryView>
      </Section>
    </>
  )
}

export function MarketPricesPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader navKey="marketPrices" />
      <DataGate>{(a, v) => <Content version={v} synthetic={a.source_type === 'synthetic'} />}</DataGate>
    </div>
  )
}
