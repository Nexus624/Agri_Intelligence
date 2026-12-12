import { useState } from 'react'
import { BarChart3, ListChecks, Scale } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { GroupedBars } from '@/components/charts/Charts'
import { AlertCard } from '@/components/common/AlertCard'
import { ChangeText, StatusBadge } from '@/components/common/Badges'
import { CropPicker } from '@/components/common/CropPicker'
import { DataGate } from '@/components/common/DataGate'
import { DataProvenanceBadge } from '@/components/common/DataProvenanceBadge'
import { PageHeader } from '@/components/common/PageHeader'
import { QueryView } from '@/components/common/QueryView'
import { RulesList } from '@/components/common/RulesList'
import { Section } from '@/components/common/Section'
import { Table, Td, Th, num } from '@/components/ui/table'
import type { CropId } from '@/config/catalog'
import { useMode } from '@/context/ModeContext'
import { useApiQuery } from '@/hooks/useApiQuery'
import { api } from '@/lib/api'
import { formatNumber } from '@/lib/format'
import { loadPreferences } from '@/lib/preferences'

function Content({ version }: { version: number }) {
  const { t } = useTranslation()
  const { isAdvanced } = useMode()
  const [crop, setCrop] = useState<CropId>(() => loadPreferences().crops[0] ?? 'tomato')
  const q = useApiQuery(() => api.intelligence(crop), [crop, version])
  return (
    <>
      <CropPicker value={crop} onChange={setCrop} />
      <QueryView q={q} slow>
        {(d) => (
          <>
            <div className="grid gap-6 lg:grid-cols-2">
              <Section icon={<BarChart3 className="size-5" />} title={t('supplyDemand.chartTitle')} subtitle={t('supplyDemand.explain')} actions={<DataProvenanceBadge kind="observed" />}>
                <GroupedBars
                  label={t('supplyDemand.chartTitle')}
                  data={d.rows.map((r) => ({ name: t(`markets.${r.market}`), supply: r.supply_qtl_per_day, demand: r.demand_qtl_per_day }))}
                  bars={[
                    { key: 'supply', name: t('supplyDemand.supply'), color: '#0f9d6b' },
                    { key: 'demand', name: t('supplyDemand.demand'), color: '#2563eb' },
                  ]}
                />
              </Section>
              <Section icon={<Scale className="size-5" />} title={t('alerts.types.excess_supply.title') + ' / ' + t('alerts.types.shortage.title')}>
                {d.alerts.length ? (
                  <div className="flex flex-col gap-2">
                    {d.alerts.map((a) => (
                      <AlertCard key={a.id} alert={a} showRule={isAdvanced} compact />
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground">{t('alerts.none')}</p>
                )}
              </Section>
            </div>
            <Section icon={<Scale className="size-5" />} title={t('supplyDemand.statusTitle')}>
              <Table>
                <thead>
                  <tr>
                    <Th>{t('supplyDemand.table.market')}</Th>
                    <Th className={num}>{t('supplyDemand.table.supply')}</Th>
                    <Th className={num}>{t('supplyDemand.table.demand')}</Th>
                    <Th className={num}>{t('supplyDemand.table.ratio')}</Th>
                    <Th className={num}>{t('supplyDemand.table.trend')}</Th>
                    <Th className={num}>{t('supplyDemand.table.expected')}</Th>
                    <Th>{t('supplyDemand.table.status')}</Th>
                    {isAdvanced && <Th>{t('supplyDemand.table.demandSource')}</Th>}
                  </tr>
                </thead>
                <tbody>
                  {d.rows.map((r) => (
                    <tr key={r.market}>
                      <Td className="font-semibold">{t(`markets.${r.market}`)}</Td>
                      <Td className={num}>{r.supply_qtl_per_day === null ? '—' : formatNumber(r.supply_qtl_per_day, 0)}</Td>
                      <Td className={num}>{r.demand_qtl_per_day === null ? '—' : formatNumber(r.demand_qtl_per_day, 0)}</Td>
                      <Td className={num}>{r.ratio === null ? '—' : `${formatNumber(r.ratio, 2)}×`}</Td>
                      <Td className={num}>
                        <ChangeText pct={r.price_trend_pct} />
                      </Td>
                      <Td className={num}>
                        <ChangeText pct={r.expected_change_pct} />
                      </Td>
                      <Td>
                        <StatusBadge status={r.status} />
                      </Td>
                      {isAdvanced && <Td className="text-sm">{t(`supplyDemand.demandSource.${r.demand_source}`)}</Td>}
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Section>
            <Section icon={<ListChecks className="size-5" />} title={t('supplyDemand.rulesTitle')}>
              <RulesList rules={d.rules} />
            </Section>
          </>
        )}
      </QueryView>
    </>
  )
}

export function SupplyDemandPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader navKey="supplyDemand" />
      <DataGate>{(_, v) => <Content version={v} />}</DataGate>
    </div>
  )
}
