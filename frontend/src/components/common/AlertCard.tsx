import { AlertTriangle, PackageX, TrendingDown, Truck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Alert } from '@/types/analytics'
import { SeverityBadge } from './Badges'

const ICONS = { excess_supply: Truck, price_crash_risk: TrendingDown, wastage_risk: PackageX, shortage: AlertTriangle }

// eslint-disable-next-line react-refresh/only-export-components
export function useAlertText() {
  const { t } = useTranslation()
  return (a: Alert) => {
    const v = a.values
    const n = (k: string, d = 0) => (v[k] === null || v[k] === undefined ? '—' : formatNumber(Number(v[k]), d))
    const params = {
      crop: t(`crops.${a.commodity}`),
      market: t(`markets.${a.market}`),
      supply: n('supply'),
      demand: n('demand'),
      ratio: n('ratio', 2),
      change: v.price_change_pct === null || v.price_change_pct === undefined ? '—' : `${Number(v.price_change_pct).toFixed(1)}%`,
      excess: n('excess_per_day'),
      shelf: n('shelf_life_days'),
      backlog: n('backlog_qtl'),
      capacity: n('storage_capacity_qtl'),
    }
    return { title: t(`alerts.types.${a.type}.title`), text: t(`alerts.types.${a.type}.text`, params) }
  }
}

export function AlertCard({ alert, showRule, compact }: { alert: Alert; showRule?: boolean; compact?: boolean }) {
  const { t } = useTranslation()
  const text = useAlertText()(alert)
  const Icon = ICONS[alert.type]
  return (
    <article
      className={cn(
        'flex gap-3 rounded-2xl border bg-white/80 p-4',
        alert.severity === 'high' ? 'border-red-300' : 'border-amber-300',
        compact && 'p-3',
      )}
    >
      <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', alert.severity === 'high' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800')}>
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold">{text.title}</h3>
          <SeverityBadge severity={alert.severity} />
        </div>
        <p className="mt-1 text-sm sm:text-base">{text.text}</p>
        {showRule && (
          <p className="text-muted-foreground mt-1 text-xs">
            {t('alerts.rule')}: {t(`alerts.ruleText.${alert.type}`, { value: alert.threshold })}
          </p>
        )}
      </div>
    </article>
  )
}
