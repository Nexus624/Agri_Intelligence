import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useHealthContext } from '@/components/layout/HealthContext'
import { api, describeError, type ApiErrorInfo } from '@/lib/api'
import type { DatasetSummary } from '@/types/analytics'

interface DatasetState {
  /** The dataset all analytics use, or null when nothing is imported. */
  active: DatasetSummary | null
  datasets: DatasetSummary[]
  loading: boolean
  error: ApiErrorInfo | null
  /** Bumps after any dataset change so pages refetch their analytics. */
  version: number
  refresh: () => Promise<void>
}

const DatasetContext = createContext<DatasetState | null>(null)

export function DatasetProvider({ children }: { children: ReactNode }) {
  const [datasets, setDatasets] = useState<DatasetSummary[]>([])
  const [activeId, setActiveId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ApiErrorInfo | null>(null)
  const [version, setVersion] = useState(0)

  const load = useCallback(
    () =>
      api
        .datasets()
        .then((list) => {
          setDatasets(list.datasets)
          setActiveId(list.active_id)
          setError(null)
        })
        .catch((e: unknown) => setError(describeError(e)))
        .finally(() => {
          setLoading(false)
          setVersion((v) => v + 1)
        }),
    [],
  )
  const refresh = useCallback(async () => {
    await load()
  }, [load])

  useEffect(() => {
    void load()
  }, [load])

  // When the server comes back online after being unreachable, reload so every page refetches.
  const healthError = useHealthContext().error !== null
  const wasOffline = useRef(false)
  useEffect(() => {
    if (healthError) wasOffline.current = true
    else if (wasOffline.current) {
      wasOffline.current = false
      void load()
    }
  }, [healthError, load])

  const value = useMemo(
    () => ({ active: datasets.find((d) => d.id === activeId) ?? null, datasets, loading, error, version, refresh }),
    [datasets, activeId, loading, error, version, refresh],
  )
  return <DatasetContext.Provider value={value}>{children}</DatasetContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useDatasets(): DatasetState {
  const ctx = useContext(DatasetContext)
  if (!ctx) throw new Error('useDatasets must be used inside DatasetProvider')
  return ctx
}
