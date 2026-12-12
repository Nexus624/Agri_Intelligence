import { useState, type FormEvent } from 'react'
import { CheckCircle2, Download, FileSearch, FlaskConical, History, Trash2, Upload } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ApiErrorView } from '@/components/common/ApiErrorView'
import { DataSourceBanner } from '@/components/common/DataGate'
import { LiveDataPanel } from '@/components/common/LiveDataPanel'
import { PageHeader } from '@/components/common/PageHeader'
import { Section } from '@/components/common/Section'
import { LoadingState } from '@/components/common/StateViews'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Table, Td, Th, num } from '@/components/ui/table'
import { useDatasets } from '@/context/DatasetContext'
import type { Language } from '@/i18n'
import { api, describeError, type ApiErrorInfo } from '@/lib/api'
import { formatCurrency, formatDate, formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { ImportOptions, ImportReport, PreviewRow } from '@/types/analytics'

const DEFAULT_OPTIONS: ImportOptions = {
  price_unit: 'auto',
  arrival_unit: 'auto',
  missing_price: 'reject',
  missing_arrival: 'keep_empty',
  duplicates: 'reject',
}

type Tx = (k: string, p?: object) => string

function Stat({ label, value, tone }: { label: string; value: number; tone?: 'good' | 'bad' | 'warn' }) {
  return (
    <div className={cn('rounded-xl border bg-white/80 p-3', tone === 'bad' && value > 0 && 'border-red-300 bg-red-50', tone === 'warn' && value > 0 && 'border-amber-300 bg-amber-50', tone === 'good' && 'border-emerald-300 bg-emerald-50')}>
      <div className="text-2xl font-bold tabular-nums">{formatNumber(value, 0)}</div>
      <div className="text-muted-foreground text-sm">{label}</div>
    </div>
  )
}

export function ImportReportView({ report, preview }: { report: ImportReport; preview?: PreviewRow[] }) {
  const { t, i18n } = useTranslation()
  const tx = t as unknown as Tx
  const lang = i18n.language as Language
  const src = (s: string) => tx(`dataManagement.report.unitSource.${s}`)
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label={t('dataManagement.report.total')} value={report.total_rows} />
        <Stat label={t('dataManagement.report.accepted')} value={report.accepted_rows} tone="good" />
        <Stat label={t('dataManagement.report.rejected')} value={report.rejected_rows} tone="bad" />
        <Stat label={t('dataManagement.report.warnings')} value={report.warnings} tone="warn" />
        <Stat label={t('dataManagement.report.exactDuplicates')} value={report.exact_duplicates_removed} tone="warn" />
        <Stat label={t('dataManagement.report.conflicting')} value={report.conflicting_duplicates} tone="bad" />
        <Stat label={t('dataManagement.report.imputedPrices') + ' / ' + t('dataManagement.report.imputedArrivals')} value={report.imputed_prices + report.imputed_arrivals} tone="warn" />
        <Stat label={t('dataManagement.report.missingArrivals')} value={report.missing_arrivals} tone="warn" />
      </div>
      <ul className="flex flex-col gap-1 text-sm">
        <li>
          {t('dataManagement.report.units', {
            price: report.units.price.unit,
            priceSource: src(report.units.price.source),
            arrival: report.units.arrival.unit,
            arrivalSource: src(report.units.arrival.source),
          })}
        </li>
        {report.conversions.map((c) => (
          <li key={`${c.field}-${c.from_unit}`}>
            {t('dataManagement.report.conversion', { rows: c.rows, field: c.field, from: c.from_unit, factor: c.factor })}
          </li>
        ))}
        {report.column_mapping && (
          <li>
            {t('dataManagement.report.mapping')}:{' '}
            <span className="font-mono text-xs">
              {Object.entries(report.column_mapping)
                .map(([k, v]) => `${k} ← "${v}"`)
                .join(', ')}
            </span>
          </li>
        )}
        {report.ignored_columns && report.ignored_columns.length > 0 && (
          <li>
            {t('dataManagement.report.ignored')}: <span className="font-mono text-xs">{report.ignored_columns.join(', ')}</span>
          </li>
        )}
      </ul>
      {report.issues.length > 0 && (
        <div>
          <h3 className="mb-2 font-semibold">{t('dataManagement.report.issuesTitle')}</h3>
          <div className="max-h-72 overflow-y-auto rounded-xl border bg-white/80">
            <Table>
              <thead>
                <tr>
                  <Th>{t('dataManagement.report.line')}</Th>
                  <Th>{t('dataManagement.report.field')}</Th>
                  <Th>{t('dataManagement.report.problem')}</Th>
                  <Th>{t('dataManagement.report.value')}</Th>
                </tr>
              </thead>
              <tbody>
                {report.issues.map((i, idx) => (
                  <tr key={idx} className={i.severity === 'error' ? 'bg-red-50/70' : 'bg-amber-50/70'}>
                    <Td className="tabular-nums">{i.line ?? '—'}</Td>
                    <Td className="font-mono text-xs">{i.field ?? '—'}</Td>
                    <Td>{tx(`dataManagement.issue.${i.code}`)}</Td>
                    <Td className="font-mono text-xs">{i.value ?? ''}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
          {report.issues_truncated && <p className="text-muted-foreground mt-1 text-xs">{t('dataManagement.report.truncated')}</p>}
        </div>
      )}
      {preview && preview.length > 0 && (
        <div>
          <h3 className="mb-2 font-semibold">{t('dataManagement.report.previewRows')}</h3>
          <Table>
            <thead>
              <tr>
                <Th>{t('pickers.crop')}</Th>
                <Th>{t('pickers.market')}</Th>
                <Th>{t('marketPrices.table.date')}</Th>
                <Th className={num}>{t('marketPrices.table.price')}</Th>
                <Th className={num}>{t('marketPrices.table.arrival')}</Th>
              </tr>
            </thead>
            <tbody>
              {preview.slice(0, 10).map((r, i) => (
                <tr key={i}>
                  <Td>{t(`crops.${r.commodity}`)}</Td>
                  <Td>{t(`markets.${r.market}`)}</Td>
                  <Td>{formatDate(r.date, lang)}</Td>
                  <Td className={num}>
                    {formatCurrency(r.modal_price)}
                    {r.price_imputed && <span className="ml-1 text-xs text-amber-700">({t('priceCard.filled')})</span>}
                  </Td>
                  <Td className={num}>{r.arrival_qtl === null ? '—' : formatNumber(r.arrival_qtl, 1)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
    </div>
  )
}

function UploadForm() {
  const { t } = useTranslation()
  const { refresh } = useDatasets()
  const [file, setFile] = useState<File | null>(null)
  const [name, setName] = useState('')
  const [sourceType, setSourceType] = useState<'observed' | 'synthetic'>('observed')
  const [note, setNote] = useState('')
  const [opts, setOpts] = useState<ImportOptions>(DEFAULT_OPTIONS)
  const [errors, setErrors] = useState<{ file?: string; name?: string; note?: string }>({})
  const [busy, setBusy] = useState<'check' | 'import' | null>(null)
  const [error, setError] = useState<ApiErrorInfo | null>(null)
  const [preview, setPreview] = useState<{ report: ImportReport; rows?: PreviewRow[] } | null>(null)
  const [imported, setImported] = useState<{ rows: number; report: ImportReport } | null>(null)

  const opt = <K extends keyof ImportOptions>(k: K) => (e: { target: { value: string } }) => setOpts((o) => ({ ...o, [k]: e.target.value as ImportOptions[K] }))

  const submit = async (mode: 'check' | 'import') => {
    const errs: typeof errors = {}
    if (!file) errs.file = t('validation.fileRequired')
    if (mode === 'import' && !name.trim()) errs.name = t('validation.nameRequired')
    if (mode === 'import' && note.trim().length < 3) errs.note = t('validation.sourceRequired')
    setErrors(errs)
    if (Object.keys(errs).length || !file) return
    setBusy(mode)
    setError(null)
    setImported(null)
    try {
      if (mode === 'check') {
        const res = await api.previewCsv(file, opts)
        setPreview({ report: res.report, rows: res.preview })
      } else {
        const ds = await api.importCsv(file, opts, { name: name.trim(), source_type: sourceType, source_note: note.trim() })
        setPreview(null)
        setImported({ rows: ds.row_count, report: ds.report! })
        await refresh()
      }
    } catch (e) {
      const info = describeError(e)
      setError(info)
      // The server sends the full report when nothing valid could be imported.
      const d = info.details as ImportReport | undefined
      if (info.code === 'no_valid_rows' && d && 'total_rows' in d) setPreview({ report: d })
    } finally {
      setBusy(null)
    }
  }
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    void submit('import')
  }

  return (
    <Section icon={<Upload className="size-5" />} title={t('dataManagement.uploadTitle')} subtitle={t('dataManagement.uploadText')} actions={
      <Button asChild variant="outline" size="sm">
        <a href={api.templateCsvUrl()} download>
          <Download /> {t('dataManagement.template')}
        </a>
      </Button>
    }>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <div className="grid gap-4 md:grid-cols-2">
          <FormField id="dm-file" label={t('dataManagement.file')} error={errors.file}>
            {(aria) => (
              <Input
                {...aria}
                type="file"
                accept=".csv,text/csv"
                className="file:bg-secondary file:text-secondary-foreground h-auto py-2 file:mr-3 file:rounded-lg file:border-0 file:px-3 file:py-1.5 file:font-semibold"
                onChange={(e) => {
                  setFile(e.target.files?.[0] ?? null)
                  setPreview(null)
                  setImported(null)
                }}
              />
            )}
          </FormField>
          <FormField id="dm-name" label={t('dataManagement.name')} error={errors.name}>
            {(aria) => <Input {...aria} value={name} placeholder={t('dataManagement.namePlaceholder')} onChange={(e) => setName(e.target.value)} />}
          </FormField>
          <FormField id="dm-type" label={t('dataManagement.sourceType')}>
            {(aria) => (
              <NativeSelect {...aria} value={sourceType} onChange={(e) => setSourceType(e.target.value as 'observed' | 'synthetic')}>
                <option value="observed">{t('dataManagement.sourceObserved')}</option>
                <option value="synthetic">{t('dataManagement.sourceSynthetic')}</option>
              </NativeSelect>
            )}
          </FormField>
          <FormField id="dm-note" label={t('dataManagement.sourceNote')} hint={t('dataManagement.sourceNoteHint')} error={errors.note}>
            {(aria) => <Input {...aria} value={note} onChange={(e) => setNote(e.target.value)} />}
          </FormField>
        </div>
        <details className="rounded-xl border bg-white/60 p-3">
          <summary className="cursor-pointer font-semibold">{t('dataManagement.optionsTitle')}</summary>
          <div className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {(['price_unit', 'arrival_unit'] as const).map((k) => (
              <FormField key={k} id={`dm-${k}`} label={t(k === 'price_unit' ? 'dataManagement.options.priceUnit' : 'dataManagement.options.arrivalUnit')}>
                {(aria) => (
                  <NativeSelect {...aria} value={opts[k]} onChange={opt(k)}>
                    <option value="auto">{t('dataManagement.options.auto')}</option>
                    <option value="quintal">{t('dataManagement.options.quintal')}</option>
                    <option value="kg">{t('dataManagement.options.kg')}</option>
                    <option value="tonne">{t('dataManagement.options.tonne')}</option>
                  </NativeSelect>
                )}
              </FormField>
            ))}
            <FormField id="dm-mp" label={t('dataManagement.options.missingPrice')}>
              {(aria) => (
                <NativeSelect {...aria} value={opts.missing_price} onChange={opt('missing_price')}>
                  <option value="reject">{t('dataManagement.options.reject')}</option>
                  <option value="interpolate">{t('dataManagement.options.interpolate')}</option>
                </NativeSelect>
              )}
            </FormField>
            <FormField id="dm-ma" label={t('dataManagement.options.missingArrival')}>
              {(aria) => (
                <NativeSelect {...aria} value={opts.missing_arrival} onChange={opt('missing_arrival')}>
                  <option value="keep_empty">{t('dataManagement.options.keepEmpty')}</option>
                  <option value="interpolate">{t('dataManagement.options.interpolate')}</option>
                  <option value="reject">{t('dataManagement.options.reject')}</option>
                </NativeSelect>
              )}
            </FormField>
            <FormField id="dm-dup" label={t('dataManagement.options.duplicates')}>
              {(aria) => (
                <NativeSelect {...aria} value={opts.duplicates} onChange={opt('duplicates')}>
                  <option value="reject">{t('dataManagement.options.dupReject')}</option>
                  <option value="keep_first">{t('dataManagement.options.dupKeepFirst')}</option>
                </NativeSelect>
              )}
            </FormField>
          </div>
        </details>
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="outline" size="lg" disabled={busy !== null} onClick={() => void submit('check')}>
            <FileSearch /> {busy === 'check' ? t('dataManagement.checking') : t('dataManagement.check')}
          </Button>
          <Button type="submit" size="lg" disabled={busy !== null}>
            <Upload /> {busy === 'import' ? t('dataManagement.importing') : t('dataManagement.import')}
          </Button>
        </div>
      </form>
      {error && <ApiErrorView error={error} className="mt-4" />}
      {imported && (
        <div className="mt-4 flex flex-col gap-3">
          <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-100 p-3 font-semibold text-emerald-900">
            <CheckCircle2 className="size-5" aria-hidden /> {t('dataManagement.imported', { rows: formatNumber(imported.rows, 0) })}
          </p>
          <ImportReportView report={imported.report} />
        </div>
      )}
      {preview && (
        <div className="mt-4">
          <h3 className="mb-2 text-lg font-semibold">{t('dataManagement.previewTitle')}</h3>
          <ImportReportView report={preview.report} preview={preview.rows} />
        </div>
      )}
    </Section>
  )
}

function DemoCard() {
  const { t } = useTranslation()
  const { refresh } = useDatasets()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiErrorInfo | null>(null)
  const create = async () => {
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
    <Section icon={<FlaskConical className="size-5" />} title={t('dataManagement.demoTitle')} subtitle={t('dataManagement.demoText')}>
      <Button variant="outline" size="lg" className="self-start" onClick={create} disabled={busy}>
        <FlaskConical /> {busy ? t('dataSource.loadingDemo') : t('dataManagement.demoButton')}
      </Button>
      {error && <ApiErrorView error={error} className="mt-3" />}
      <p className="text-muted-foreground mt-4 text-sm">{t('dataManagement.liveNote')}</p>
    </Section>
  )
}

function HistoryTable() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Language
  const { datasets, active, loading, error, refresh } = useDatasets()
  const [actionError, setActionError] = useState<ApiErrorInfo | null>(null)
  const act = async (fn: () => Promise<unknown>) => {
    setActionError(null)
    try {
      await fn()
      await refresh()
    } catch (e) {
      setActionError(describeError(e))
    }
  }
  return (
    <Section icon={<History className="size-5" />} title={t('dataManagement.historyTitle')}>
      {active && <DataSourceBanner dataset={active} className="mb-4" />}
      {loading ? (
        <LoadingState />
      ) : error ? (
        <ApiErrorView error={error} onRetry={() => void refresh()} />
      ) : datasets.length === 0 ? (
        <p className="text-muted-foreground">{t('dataManagement.historyEmpty')}</p>
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>{t('dataManagement.history.name')}</Th>
              <Th>{t('dataManagement.history.type')}</Th>
              <Th className={num}>{t('dataManagement.history.rows')}</Th>
              <Th className={num}>{t('dataManagement.history.rejected')}</Th>
              <Th>{t('dataManagement.history.range')}</Th>
              <Th>{t('dataManagement.history.added')}</Th>
              <Th>{t('dataManagement.history.actions')}</Th>
            </tr>
          </thead>
          <tbody>
            {datasets.map((d) => (
              <tr key={d.id} className={cn(d.is_active && 'bg-emerald-50')}>
                <Td>
                  <div className="font-semibold">{d.name}</div>
                  <div className="text-muted-foreground max-w-xs text-xs">{d.source_note}</div>
                </Td>
                <Td>
                  <span className={cn('rounded-md px-2 py-0.5 text-xs font-bold', d.source_type === 'synthetic' ? 'bg-amber-500 text-white' : 'bg-slate-700 text-white')}>
                    {d.source_type === 'synthetic'
                      ? t('dataSource.synthetic')
                      : d.source_type === 'government'
                        ? t('dataSource.government')
                        : t('dataSource.observed')}
                  </span>
                </Td>
                <Td className={num}>{formatNumber(d.row_count, 0)}</Td>
                <Td className={num}>{formatNumber(d.rejected_count, 0)}</Td>
                <Td className="whitespace-nowrap">{d.date_min && d.date_max ? `${formatDate(d.date_min, lang)} – ${formatDate(d.date_max, lang)}` : '—'}</Td>
                <Td className="whitespace-nowrap">{d.created_at ? formatDate(d.created_at, lang) : '—'}</Td>
                <Td>
                  <div className="flex flex-wrap gap-2">
                    {d.is_active ? (
                      <span className="bg-primary text-primary-foreground rounded-full px-3 py-1 text-xs font-bold">{t('dataManagement.history.active')}</span>
                    ) : (
                      <Button size="sm" onClick={() => void act(() => api.activateDataset(d.id))}>
                        {t('dataManagement.history.use')}
                      </Button>
                    )}
                    <Button asChild size="sm" variant="outline">
                      <a href={api.cleanedCsvUrl(d.id)} download>
                        <Download /> {t('dataManagement.history.download')}
                      </a>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-destructive"
                      onClick={() => {
                        if (window.confirm(t('dataManagement.history.confirmDelete', { name: d.name }))) void act(() => api.deleteDataset(d.id))
                      }}
                    >
                      <Trash2 /> {t('dataManagement.history.delete')}
                    </Button>
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      {actionError && <ApiErrorView error={actionError} className="mt-3" />}
    </Section>
  )
}

export function DataManagementPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader navKey="dataManagement" />
      <LiveDataPanel />
      <UploadForm />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <HistoryTable />
        </div>
        <DemoCard />
      </div>
    </div>
  )
}
