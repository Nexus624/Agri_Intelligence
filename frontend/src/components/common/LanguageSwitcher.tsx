import { Languages } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { SUPPORTED_LANGUAGES, setLanguage, type Language } from '@/i18n'
import { cn } from '@/lib/utils'

interface LanguageSwitcherProps {
  tone?: 'dark' | 'light'
  size?: 'sm' | 'lg'
  className?: string
}

/**
 * English ⇄ ಕನ್ನಡ segmented switch. Each language name is always written in its own
 * script so a farmer can find their language whatever language is active.
 */
export function LanguageSwitcher({ tone = 'dark', size = 'sm', className }: LanguageSwitcherProps) {
  const { t, i18n } = useTranslation()
  const current = i18n.language as Language

  return (
    <div
      role="group"
      aria-label={t('language.switcherLabel')}
      className={cn(
        'inline-flex items-center gap-1 rounded-full p-1',
        tone === 'dark' ? 'glass-dark border' : 'bg-muted border',
        className,
      )}
    >
      {size === 'lg' && <Languages className="text-muted-foreground mx-2 size-5" aria-hidden />}
      {SUPPORTED_LANGUAGES.map((lng) => {
        const active = current === lng
        return (
          <button
            key={lng}
            type="button"
            lang={lng}
            aria-pressed={active}
            onClick={() => void setLanguage(lng)}
            className={cn(
              'rounded-full font-semibold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60',
              size === 'lg' ? 'min-h-11 px-5 text-base' : 'min-h-9 px-3.5 text-sm',
              active
                ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-sm'
                : tone === 'dark'
                  ? 'text-white/85 hover:bg-white/10 hover:text-white'
                  : 'text-card-foreground hover:bg-white',
            )}
          >
            {t(`language.${lng}`)}
          </button>
        )
      })}
    </div>
  )
}
