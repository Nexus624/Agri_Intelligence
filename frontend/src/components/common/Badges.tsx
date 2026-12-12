import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import type { MarketStatus, Severity } from '@/types/analytics'

const SEVERITY: Record<Severity, string> = {
  high: 'bg-red-600 text-white',
  medium: 'bg-amber-400 text-amber-950',
  low: 'bg-slate-200 text-slate-800',
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  const { t } = useTranslation()
  return (
    <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold tracking-wide uppercase', SEVERITY[severity])}>
      {t(`alerts.severity.${severity}`)}
    </span>
  )
}

const STATUS: Record<MarketStatus, string> = {
  surplus: 'bg-red-100 text-red-800 ring-red-200',
  shortage: 'bg-amber-100 text-amber-900 ring-amber-200',
  balanced: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
  unknown: 'bg-slate-100 text-slate-700 ring-slate-200',
}


export function StatusBadge({ status }: { status: MarketStatus }) {
  const { t } = useTranslation()
  return (
    <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-sm font-semibold whitespace-nowrap ring-1', STATUS[status])}>
      {t(`supplyDemand.status.${status}`)}
    </span>
  )
}

export function ChangeText({ pct, className }: { pct: number | null | undefined; className?: string }) {
  if (pct === null || pct === undefined) return <span className={cn('text-muted-foreground', className)}>—</span>
  const cls = pct > 0.5 ? 'text-emerald-700' : pct < -0.5 ? 'text-red-700' : 'text-slate-600'
  return (
    <span className={cn('font-semibold tabular-nums', cls, className)}>
      {pct > 0 ? '+' : ''}
      {pct.toFixed(1)}%
    </span>
  )
}
