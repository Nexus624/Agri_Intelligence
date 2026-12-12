import { useState } from 'react'
import { AlertTriangle, CloudDownload, RefreshCw, Server, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ApiErrorView } from '@/components/common/ApiErrorView'
import { Section } from '@/components/common/Section'
import { Button } from '@/components/ui/button'
import { useApiQuery } from '@/hooks/useApiQuery'
import type { Language } from '@/i18n'
import { api, describeError, type ApiErrorInfo } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { useDatasets } from '@/context/DatasetContext'
import { cn } from '@/lib/utils'

/**
 * Automatic government market data panel: what is configured, when it last ran and how old the
 * stored records are. A refresh is only offered when a source is configured.
 */
export function LiveDataPanel() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Language
  const { refresh: refreshDatasets } = useDatasets()
  const q = useApiQuery(api.marketDataStatus, [])
  const providers = useApiQuery(api.marketDataProviders, [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiErrorInfo | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const runRefresh = async () => {
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      const res = await api.refreshMarketData()
      setMessage(res.message)
      q.refetch()
      await refreshDatasets()
    } catch (e) {
      setError(describeError(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Section
      icon={<CloudDownload className="size-5" />}
      title={t('liveData.title')}
      subtitle={t('liveData.subtitle')}
      actions={
        <Button size="sm" variant="outline" onClick={() => void runRefresh()} disabled={busy || !q.data?.configured}>
          <RefreshCw className={cn(busy && 'animate-spin')} /> {busy ? t('liveData.refreshing') : t('liveData.refresh')}
        </Button>
      }
    >
      {q.loading ? (
        <p className="text-muted-foreground text-sm">{t('common.loading')}</p>
      ) : q.error ? (
        <ApiErrorView error={q.error} onRetry={() => void q.refetch()} />
      ) : q.data ? (
        <div className="flex flex-col gap-4">
          <div
            className={cn(
              'flex flex-wrap items-center gap-2 rounded-xl border p-3 text-sm',
              q.data.configured ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : 'border-amber-300 bg-amber-50 text-amber-900',
            )}
          >
            {q.data.configured ? <ShieldCheck className="size-4" aria-hidden /> : <AlertTriangle className="size-4" aria-hidden />}
            <span className="font-semibold">
              {q.data.configured ? t('liveData.connected') : t('liveData.notConfigured')}
            </span>
            <span className="opacity-90">
              {q.data.configured
                ? t('liveData.sourceActive', { source: q.data.primary_source })
                : t('liveData.envHint')}
            </span>
          </div>

          <dl className="grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-4">
            <div>
              <dt className="text-muted-foreground">{t('liveData.lastSync')}</dt>
              <dd className="mt-0.5 font-semibold">
                {q.data.last_successful_run?.finished_at
                  ? formatDate(q.data.last_successful_run.finished_at, lang)
                  : t('liveData.never')}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t('liveData.latestRecord')}</dt>
              <dd className="mt-0.5 font-semibold">{q.data.dataset?.date_max ? formatDate(q.data.dataset.date_max, lang) : '—'}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t('liveData.storedRows')}</dt>
              <dd className="mt-0.5 font-semibold tabular-nums">{q.data.dataset?.row_count ?? 0}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t('liveData.frequency')}</dt>
              <dd className="mt-0.5 font-semibold">{q.data.next_run_hint}</dd>
            </div>
          </dl>

          {q.data.last_run && (
            <div className="rounded-xl border bg-white/70 p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-xs font-bold',
                    q.data.last_run.status === 'success' && 'bg-emerald-600 text-white',
                    q.data.last_run.status === 'partial' && 'bg-amber-500 text-white',
                    q.data.last_run.status === 'failed' && 'bg-red-600 text-white',
                    q.data.last_run.status === 'skipped' && 'bg-slate-600 text-white',
                  )}
                >
                  {t(`liveData.status.${q.data.last_run.status}`)}
                </span>
                <span className="text-muted-foreground">
                  {q.data.last_run.source || t('liveData.noSource')} · {q.data.last_run.started_at ? formatDate(q.data.last_run.started_at, lang) : ''}
                </span>
              </div>
              <p className="mt-1">{q.data.last_run.message}</p>
            </div>
          )}

          {q.data.stale && (
            <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              {t('liveData.stale', { days: q.data.data_age_days ?? 0 })}
            </p>
          )}
          {message && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">{message}</p>}
          {error && <ApiErrorView error={error} />}
          <p className="text-muted-foreground text-xs">{q.data.limitation}</p>

          <div>
            <h3 className="mb-2 text-sm font-semibold">{t('liveData.providersTitle')}</h3>
            <ul className="flex flex-col gap-2">
              {(providers.data?.providers ?? []).map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-2 rounded-xl border bg-white/70 p-3 text-sm">
                  <Server className="text-muted-foreground size-4" aria-hidden />
                  <span className="font-semibold">{p.name}</span>
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-xs font-bold',
                      p.configured ? 'bg-emerald-600 text-white' : 'bg-slate-500 text-white',
                    )}
                  >
                    {p.configured ? t('liveData.providerOn') : t('liveData.providerOff')}
                  </span>
                  <span className="text-muted-foreground w-full sm:w-auto">{p.note}</span>
                </li>
              ))}
            </ul>
            <p className="text-muted-foreground mt-2 text-xs">{t('liveData.csvStillWorks')}</p>
          </div>
        </div>
      ) : null}
    </Section>
  )
}
