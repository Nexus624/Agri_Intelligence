import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

export type ViewMode = 'farmer' | 'advanced'
export const MODE_STORAGE_KEY = 'agri-intelligence.view-mode'

function readMode(): ViewMode {
  try {
    return window.localStorage.getItem(MODE_STORAGE_KEY) === 'advanced' ? 'advanced' : 'farmer'
  } catch {
    return 'farmer'
  }
}

interface ModeState {
  mode: ViewMode
  isAdvanced: boolean
  setMode: (m: ViewMode) => void
}

const ModeContext = createContext<ModeState | null>(null)

/** Farmer mode (default) vs Advanced analytics mode; remembered on this device. */
export function ModeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ViewMode>(readMode)
  const setMode = useCallback((m: ViewMode) => {
    setModeState(m)
    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, m)
    } catch {
      // not remembered if storage is unavailable
    }
  }, [])
  const value = useMemo(() => ({ mode, isAdvanced: mode === 'advanced', setMode }), [mode, setMode])
  return <ModeContext.Provider value={value}>{children}</ModeContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useMode(): ModeState {
  const ctx = useContext(ModeContext)
  if (!ctx) throw new Error('useMode must be used inside ModeProvider')
  return ctx
}
