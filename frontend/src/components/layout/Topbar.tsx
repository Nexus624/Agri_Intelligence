import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ApiStatusIndicator } from '@/components/common/ApiStatusIndicator'
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher'
import { ModeSwitcher } from '@/components/common/ModeSwitcher'
import { matchNavItem } from '@/config/navigation'
import { BrandMark } from './BrandMark'
import { WhatsNewButton } from './WhatsNewButton'

export function Topbar() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const current = matchNavItem(pathname)

  return (
    <header className="glass-dark sticky top-0 z-20 print:hidden flex h-16 items-center gap-3 border-b px-4 sm:px-6 lg:h-20">
      <div className="lg:hidden">
        <BrandMark showTagline={false} />
      </div>
      <div className="hidden min-w-0 flex-1 lg:block">
        <div className="text-sidebar-muted text-xs">{t('app.name')}</div>
        <div className="truncate text-base font-semibold text-white">
          {current ? t(`nav.items.${current.key}.label`) : t('notFound.title')}
        </div>
      </div>
      <div className="flex-1 lg:hidden" />
      <ModeSwitcher className="hidden md:inline-flex" />
      <WhatsNewButton />
      <LanguageSwitcher />
      <ApiStatusIndicator compact className="sm:hidden" />
      <ApiStatusIndicator className="hidden border-l border-white/15 pl-4 sm:inline-flex" />
    </header>
  )
}
