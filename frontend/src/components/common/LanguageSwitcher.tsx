import { ChevronDown, Languages } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LANGUAGE_NAMES, SUPPORTED_LANGUAGES, setLanguage, type Language } from '@/i18n'
import { cn } from '@/lib/utils'

interface LanguageSwitcherProps {
  tone?: 'dark' | 'light'
  size?: 'sm' | 'lg'
  className?: string
}

/**
 * Language selector for all seven supported languages. Each name is written in its own script.
 * Switching is instant (no reload) and the choice is remembered on this device.
 */
export function LanguageSwitcher({ tone = 'dark', size = 'sm', className }: LanguageSwitcherProps) {
  const { t, i18n } = useTranslation()
  const current = (i18n.resolvedLanguage ?? i18n.language) as Language

  return (
    <label
      className={cn(
        'inline-flex items-center gap-1 rounded-full border p-1',
        tone === 'dark' ? 'glass-dark text-white' : 'bg-muted text-card-foreground',
        className,
      )}
    >
      <Languages className={cn('ml-2 shrink-0', size === 'lg' ? 'size-5' : 'size-4')} aria-hidden />
      <span className="sr-only">{t('language.switcherLabel')}</span>
      <span className="relative inline-flex items-center">
        <select
          value={current}
          onChange={(e) => void setLanguage(e.target.value as Language)}
          aria-label={t('language.switcherLabel')}
          className={cn(
            'cursor-pointer appearance-none rounded-full bg-transparent py-1 pr-7 pl-2 font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60',
            size === 'lg' ? 'min-h-11 text-base' : 'min-h-9 text-sm',
            tone === 'dark' ? 'text-white' : 'text-card-foreground',
          )}
        >
          {SUPPORTED_LANGUAGES.map((lng) => (
            <option key={lng} value={lng} lang={lng} className="text-slate-900">
              {LANGUAGE_NAMES[lng]}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 size-4 opacity-80" aria-hidden />
      </span>
    </label>
  )
}
