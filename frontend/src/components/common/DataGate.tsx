import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Database, FlaskConical, ShieldAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { findNavItem } from '@/config/navigation'
import { useDatasets } from '@/context/DatasetContext'
import type { Language } from '@/i18n'
import { api, describeError, type ApiErrorInfo } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { DatasetInfo, DatasetSummary } from '@/types/analytics'
import { ApiErrorView } from './ApiErrorView'
import { EmptyState, LoadingState } from './StateViews'

/** Which dataset the numbers on this page come from — always visible above analytics. */
export function DataSourceBanner({ dataset, className }: { dataset: DatasetInfo; className?: string }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Language
  const synthetic = dataset.source_type === 'synthetic'
  const government = dataset.source_type === 'government'
  return (
    <div
      role="note"
      className={cn(
        'flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border px-4 py-2.5 text-sm',
        synthetic ? 'border-amber-300/60 bg-amber-100/95 text-amber-950' : 'glass-dark border-white/15 text-white',
        className,
      )}
    >
      <span className="inline-flex items-center gap-2 font-semibold">
        {synthetic ? <ShieldAlert className="size-4" aria-hidden /> : <Database className="size-4" aria-hidden />}
        {t('dataSource.label')}:
      </span>
      <span className={cn('rounded-md px-2 py-0.5 text-xs font-bold tracking-wide', synthetic ? 'bg-amber-500 text-white' : 'bg-white/15')}>
        {synthetic ? t('dataSource.synthetic') : government ? t('dataSource.government') : t('dataSource.observed')}
      </span>
      <span className="font-medium">{dataset.name}</span>
      {dataset.date_min && dataset.date_max && (
        <span className="opacity-85">
          {t('dataSource.range', { from: formatDate(dataset.date_min, lang), to: formatDate(dataset.date_max, lang) })}
        </span>
      )}
      {synthetic && <span className="w-full text-xs sm:w-auto">{t('dataSource.syntheticWarning')}</span>}
    </div>
  )
}

/** Shown when nothing has been imported: real actions only (go upload, or create labelled demo data). */
export function NoDataPanel({ className }: { className?: string }) {
  const { t } = useTranslation()
  const { refresh } = useDatasets()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiErrorInfo | null>(null)
  const loadDemo = async () => {
    setBusy(true)
    setError(null)
    try {
      await api.createSynthetic()
      await refresh()
    } catch (e) {
      setError(describeError(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className={cn('glass rounded-2xl p-2', className)}>
      <EmptyState farmer title={t('dataSource.noneTitle')} description={t('dataSource.noneText')}>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild size="lg">
            <Link to={findNavItem('dataManagement').path}>
              <Database /> {t('dataSource.goToData')}
            </Link>
          </Button>
          <Button variant="outline" size="lg" onClick={loadDemo} disabled={busy}>
            <FlaskConical /> {busy ? t('dataSource.loadingDemo') : t('dataSource.loadDemo')}
          </Button>
        </div>
        {error && <ApiErrorView error={error} className="mt-4" />}
      </EmptyState>
    </div>
  )
}

/**
 * Renders children only when a dataset is active; otherwise explains what to do.
 * Always shows which dataset the page's numbers come from.
 */
export function DataGate({ children, showBanner = true }: { children: (active: DatasetSummary, version: number) => ReactNode; showBanner?: boolean }) {
  const { active, loading, error, refresh, version } = useDatasets()
  if (loading) return <LoadingState className="glass rounded-2xl" />
  if (error) return <ApiErrorView error={error} onRetry={() => void refresh()} className="glass" />
  if (!active) return <NoDataPanel />
  return (
    <div className="flex flex-col gap-6">
      {showBanner && <DataSourceBanner dataset={active} />}
      {children(active, version)}
    </div>
  )
}
