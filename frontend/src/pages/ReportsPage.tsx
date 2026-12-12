import { useState } from 'react'
import { Download, Printer } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { AlertCard } from '@/components/common/AlertCard'
import { ChangeText, StatusBadge } from '@/components/common/Badges'
import { CropPicker } from '@/components/common/CropPicker'
import { DataGate, DataSourceBanner } from '@/components/common/DataGate'
import { BrandLogoMark } from '@/components/common/Illustrations'
import { PageHeader } from '@/components/common/PageHeader'
import { QueryView } from '@/components/common/QueryView'
import { Button } from '@/components/ui/button'
import { Table, Td, Th, num } from '@/components/ui/table'
import type { CropId } from '@/config/catalog'
import { useApiQuery } from '@/hooks/useApiQuery'
import type { Language } from '@/i18n'
import { api } from '@/lib/api'
import { formatCurrency, formatDate, formatDateTime, formatNumber } from '@/lib/format'
import { loadPreferences } from '@/lib/preferences'
import type { ReportSummary } from '@/types/analytics'

function H({ children }: { children: string }) {
  return <h2 className="mt-6 mb-2 border-b-2 border-emerald-600 pb-1 text-lg font-bold text-emerald-900">{children}</h2>
}

function Report({ r }: { r: ReportSummary }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Language
  const mk = (m: string) => t(`markets.${m}` as 'markets.hubballi')
  return (
    <article className="rounded-2xl bg-white p-5 text-slate-900 shadow-xl sm:p-8 print:p-0 print:shadow-none">
      <header className="flex flex-wrap items-center gap-4 border-b pb-4">
        <BrandLogoMark className="size-14" />
        <div className="flex-1">
          <div className="text-xl font-extrabold tracking-wide text-emerald-900">{t('app.name')}</div>
          <div className="text-xs font-semibold tracking-[0.2em] text-emerald-700">{t('app.tagline')}</div>
        </div>
        <div className="text-right">
          <div className="text-lg font-bold">
            {t('reports.title')}: {t(`crops.${r.commodity}`)}
          </div>
          <div className="text-sm text-slate-600">{t('reports.generated', { date: formatDateTime(r.generated_at, lang) })}</div>
        </div>
      </header>
      <DataSourceBanner dataset={r.dataset} className="mt-4 print:border print:bg-white print:text-black" />

      <H>{t('reports.pricesTitle')}</H>
      <Table>
        <thead>
          <tr>
            <Th>{t('marketPrices.table.market')}</Th>
            <Th>{t('marketPrices.table.date')}</Th>
            <Th className={num}>{t('marketPrices.table.price')}</Th>
            <Th className={num}>{t('marketPrices.table.avg7')}</Th>
            <Th className={num}>{t('marketPrices.table.arrival')}</Th>
          </tr>
        </thead>
        <tbody>
          {r.prices.map((p) => (
            <tr key={p.market}>
              <Td className="font-semibold">{mk(p.market)}</Td>
              <Td>{formatDate(p.date, lang)}</Td>
              <Td className={num}>{formatCurrency(p.modal_price)}</Td>
              <Td className={num}>{formatCurrency(p.avg_7d)}</Td>
              <Td className={num}>{p.arrival_qtl === null ? '—' : formatNumber(p.arrival_qtl, 0)}</Td>
            </tr>
          ))}
        </tbody>
      </Table>

      <H>{t('reports.forecastTitle')}</H>
      <Table>
        <thead>
          <tr>
            <Th>{t('marketPrices.table.market')}</Th>
            {r.forecasts.find((f) => f.forecast)?.forecast?.map((p) => (
              <Th key={p.date} className={num}>
                {formatDate(p.date, lang)}
              </Th>
            ))}
          </tr>
        </thead>
        <tbody>
          {r.forecasts.map((f) => (
            <tr key={f.market}>
              <Td className="font-semibold">{mk(f.market)}</Td>
              {f.forecast ? (
                f.forecast.map((p) => (
                  <Td key={p.date} className={num}>
                    {formatNumber(p.price, 0)}
                  </Td>
                ))
              ) : (
                <Td className="text-muted-foreground">{t('prediction.compare.unavailable')}</Td>
              )}
            </tr>
          ))}
        </tbody>
      </Table>

      <H>{t('reports.accuracyTitle')}</H>
      <Table>
        <thead>
          <tr>
            <Th>{t('marketPrices.table.market')}</Th>
            <Th>{t('prediction.accuracy.model')}</Th>
            <Th className={num}>MAE</Th>
            <Th className={num}>RMSE</Th>
            <Th className={num}>
              {t('prediction.accuracy.baseline')} MAE / RMSE
            </Th>
          </tr>
        </thead>
        <tbody>
          {r.forecasts
            .filter((f) => !f.unavailable)
            .map((f) => (
              <tr key={f.market}>
                <Td className="font-semibold">{mk(f.market)}</Td>
                <Td>{f.selected_model ? t(`prediction.models.${f.selected_model}`) : '—'}</Td>
                <Td className={num}>₹{formatNumber(f.mae ?? 0, 0)}</Td>
                <Td className={num}>₹{formatNumber(f.rmse ?? 0, 0)}</Td>
                <Td className={num}>
                  ₹{formatNumber(f.baseline_mae ?? 0, 0)} / ₹{formatNumber(f.baseline_rmse ?? 0, 0)}
                </Td>
              </tr>
            ))}
        </tbody>
      </Table>

      <H>{t('reports.situationTitle')}</H>
      <Table>
        <thead>
          <tr>
            <Th>{t('supplyDemand.table.market')}</Th>
            <Th className={num}>{t('supplyDemand.table.supply')}</Th>
            <Th className={num}>{t('supplyDemand.table.demand')}</Th>
            <Th className={num}>{t('supplyDemand.table.trend')}</Th>
            <Th>{t('supplyDemand.table.status')}</Th>
          </tr>
        </thead>
        <tbody>
          {r.intelligence.map((row) => (
            <tr key={row.market}>
              <Td className="font-semibold">{mk(row.market)}</Td>
              <Td className={num}>{row.supply_qtl_per_day === null ? '—' : formatNumber(row.supply_qtl_per_day, 0)}</Td>
              <Td className={num}>{row.demand_qtl_per_day === null ? '—' : formatNumber(row.demand_qtl_per_day, 0)}</Td>
              <Td className={num}>
                <ChangeText pct={row.price_trend_pct} />
              </Td>
              <Td>
                <StatusBadge status={row.status} />
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>

      <H>{t('reports.alertsTitle')}</H>
      {r.alerts.length ? (
        <div className="grid gap-2 sm:grid-cols-2 print:grid-cols-2">
          {r.alerts.map((a) => (
            <AlertCard key={a.id} alert={a} compact showRule />
          ))}
        </div>
      ) : (
        <p>{t('reports.noAlerts')}</p>
      )}

      <H>{t('reports.assumptionsTitle')}</H>
      <p className="text-sm">
        {t('bestMarket.assumptions', {
          handling: formatNumber(r.assumptions.transport.handling_per_qtl),
          rate: formatNumber(r.assumptions.transport.rate_per_qtl_per_km),
          factor: formatNumber(r.assumptions.transport.road_factor),
        })}
      </p>
      <footer className="mt-6 border-t pt-3 text-xs text-slate-600">
        {t('reports.footer')} {t('prediction.limitations.not_guaranteed')}
      </footer>
    </article>
  )
}

function Content({ version }: { version: number }) {
  const { t } = useTranslation()
  const [crop, setCrop] = useState<CropId>(() => loadPreferences().crops[0] ?? 'tomato')
  const q = useApiQuery(() => api.report(crop), [crop, version])
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <CropPicker value={crop} onChange={setCrop} />
        <div className="flex-1" />
        <Button size="lg" variant="glass" onClick={() => window.print()} disabled={!q.data}>
          <Printer /> {t('reports.print')}
        </Button>
        <Button asChild size="lg" variant="sun">
          <a href={api.reportCsvUrl(crop)} download>
            <Download /> {t('reports.csv')}
          </a>
        </Button>
      </div>
      <QueryView q={q} slow>
        {(r) => <Report r={r} />}
      </QueryView>
    </>
  )
}

export function ReportsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="print:hidden">
        <PageHeader navKey="reports" />
      </div>
      <DataGate showBanner={false}>{(_, v) => <Content version={v} />}</DataGate>
    </div>
  )
}
