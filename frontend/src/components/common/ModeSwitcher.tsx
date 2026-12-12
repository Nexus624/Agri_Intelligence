import { useTranslation } from 'react-i18next'
import { useMode, type ViewMode } from '@/context/ModeContext'
import { cn } from '@/lib/utils'

/** Farmer ↔ Advanced view switch (same look as the language switcher). */
export function ModeSwitcher({ tone = 'dark', size = 'sm', className }: { tone?: 'dark' | 'light'; size?: 'sm' | 'lg'; className?: string }) {
  const { t } = useTranslation()
  const { mode, setMode } = useMode()
  const modes: ViewMode[] = ['farmer', 'advanced']
  return (
    <div role="group" aria-label={t('mode.switcherLabel')} className={cn('inline-flex rounded-full p-1', tone === 'dark' ? 'bg-black/25 ring-1 ring-white/15' : 'bg-black/5', className)}>
      {modes.map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={mode === m}
          title={t(m === 'farmer' ? 'mode.farmerHint' : 'mode.advancedHint')}
          onClick={() => setMode(m)}
          className={cn(
            'rounded-full font-semibold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-sidebar-primary/60',
            size === 'lg' ? 'min-h-12 px-5 text-base' : 'min-h-9 px-3 text-sm',
            mode === m
              ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow'
              : tone === 'dark'
                ? 'text-white/85 hover:text-white'
                : 'text-card-foreground/80 hover:bg-white',
          )}
        >
          {t(`mode.${m}`)}
        </button>
      ))}
    </div>
  )
}
