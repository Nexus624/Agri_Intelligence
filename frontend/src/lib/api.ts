import axios, { AxiosError } from 'axios'
import i18n from 'i18next'
import { env } from '@/config/env'
import type { CropId, MarketId } from '@/config/catalog'
import type { ApiErrorBody, HealthResponse } from '@/types/api'
import type {
  AnalyticsResponse,
  AssistantReply,
  Assumptions,
  Catalog,
  CompareResponse,
  DatasetList,
  DatasetSummary,
  ForecastResponse,
  MarketDataProvider,
  MarketDataStatus,
  HistoryResponse,
  ImportOptions,
  IntelligenceResponse,
  PreviewResponse,
  PricesResponse,
  RecommendationRequest,
  RecommendationResponse,
  ReportSummary,
  SimulationRequest,
  SimulationResponse,
} from '@/types/analytics'

/** Shared Axios instance — every backend call goes through here. */
export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  // Forecasts are computed on first request (model backtests); allow time for a cold server.
  timeout: 90_000,
  headers: { Accept: 'application/json' },
})

/**
 * Language-neutral description of a failed request. Components translate it with
 * `t(error.key, error.params)`, so error text follows the selected language.
 */
export interface ApiErrorInfo {
  key: string
  params?: Record<string, string | number>
  /** Machine-readable server code, e.g. "no_dataset". */
  code?: string
  details?: unknown
  /** Original English message from the server, shown only as technical detail. */
  serverMessage?: string
}

export function describeError(err: unknown): ApiErrorInfo {
  if (err instanceof AxiosError) {
    const body = err.response?.data as Partial<ApiErrorBody> | undefined
    const code = body?.error?.code
    const details = body?.error?.details
    if (code && i18n.exists(`errors.codes.${code}`)) {
      const params: Record<string, string> = {}
      if (details && typeof details === 'object' && 'missing' in details && Array.isArray(details.missing)) {
        params.missing = (details.missing as string[]).join(', ')
      }
      return { key: `errors.codes.${code}`, params, code, details, serverMessage: body?.error?.message }
    }
    if (err.code === 'ECONNABORTED') return { key: 'errors.timeout' }
    if (!err.response) return { key: 'errors.network', serverMessage: `${env.apiBaseUrl} unreachable` }
    return { key: 'errors.http', params: { status: err.response.status }, code, serverMessage: body?.error?.message }
  }
  return { key: 'errors.unknown', serverMessage: err instanceof Error ? err.message : undefined }
}

const get = async <T,>(url: string, params?: Record<string, unknown>) => (await apiClient.get<T>(url, { params })).data

function uploadForm(file: File, options: ImportOptions, extra: Record<string, string> = {}) {
  const fd = new FormData()
  fd.append('file', file)
  for (const [k, v] of Object.entries({ ...options, ...extra })) fd.append(k, v)
  return fd
}

export const api = {
  health: () => get<HealthResponse>('/health'),
  catalog: () => get<Catalog>('/catalog'),

  datasets: () => get<DatasetList>('/datasets'),
  previewCsv: async (file: File, options: ImportOptions) =>
    (await apiClient.post<PreviewResponse>('/datasets/preview', uploadForm(file, options))).data,
  importCsv: async (file: File, options: ImportOptions, meta: { name: string; source_type: string; source_note: string }) =>
    (await apiClient.post<DatasetSummary>('/datasets', uploadForm(file, options, meta))).data,
  createSynthetic: async (days = 540) => (await apiClient.post<DatasetSummary>('/datasets/synthetic', { days })).data,
  activateDataset: async (id: number) => (await apiClient.post<DatasetSummary>(`/datasets/${id}/activate`)).data,
  deleteDataset: async (id: number) => {
    await apiClient.delete(`/datasets/${id}`)
  },
  cleanedCsvUrl: (id: number) => `${env.apiBaseUrl}/datasets/${id}/cleaned.csv`,
  templateCsvUrl: () => `${env.apiBaseUrl}/datasets/template.csv`,

  prices: (commodity?: CropId) => get<PricesResponse>('/markets/prices', commodity ? { commodity } : undefined),
  history: (commodity: CropId, days: number) => get<HistoryResponse>('/markets/history', { commodity, days }),
  forecast: (commodity: CropId, market: MarketId, horizon: number) =>
    get<ForecastResponse>('/forecasts', { commodity, market, horizon }),
  compare: (commodity: CropId, horizon: number) => get<CompareResponse>('/forecasts/compare', { commodity, horizon }),
  intelligence: (commodity?: CropId) =>
    get<IntelligenceResponse>('/intelligence', commodity ? { commodity } : undefined),
  recommend: async (body: RecommendationRequest) =>
    (await apiClient.post<RecommendationResponse>('/recommendations', body)).data,
  simulate: async (body: SimulationRequest) => (await apiClient.post<SimulationResponse>('/simulations', body)).data,
  analytics: (commodity: CropId) => get<AnalyticsResponse>('/analytics', { commodity }),
  report: (commodity: CropId) => get<ReportSummary>('/reports/summary', { commodity }),
  reportCsvUrl: (commodity: CropId) => `${env.apiBaseUrl}/reports/summary.csv?commodity=${commodity}`,

  marketDataStatus: () => get<MarketDataStatus>('/market-data/status'),
  marketDataProviders: () => get<{ providers: MarketDataProvider[] }>('/market-data/providers'),
  refreshMarketData: async () =>
    (await apiClient.post<{ status: string; message: string }>('/market-data/refresh')).data,

  ask: async (body: { question: string; commodity?: CropId; market?: MarketId }) =>
    (await apiClient.post<AssistantReply>('/assistant/ask', body)).data,

  settings: () => get<Assumptions>('/settings'),
  saveSettings: async (a: Assumptions) => (await apiClient.put<Assumptions>('/settings', a)).data,
  resetSettings: async () => (await apiClient.delete<Assumptions>('/settings')).data,
}
