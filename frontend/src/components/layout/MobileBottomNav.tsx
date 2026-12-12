import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { Menu } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { NAV_ITEMS } from '@/config/navigation'
import { cn } from '@/lib/utils'
import { BrandMark } from './BrandMark'
import { SidebarNav } from './SidebarNav'

const itemCls = 'flex min-h-16 flex-1 flex-col items-center justify-center gap-1 px-1 text-[11px] leading-tight font-medium transition-colors'

/** Phone/tablet navigation: 4 most-used pages + "More" (full menu drawer). Big touch targets. */
export function MobileBottomNav() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  return (
    <nav
      aria-label={t('nav.menuTitle')}
      className="glass-dark fixed inset-x-0 bottom-0 z-30 flex border-t pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden"
    >
      {NAV_ITEMS.filter((i) => i.mobilePrimary).map((item) => (
        <NavLink
          key={item.key}
          to={item.path}
          end={item.path === '/'}
          className={({ isActive }) => cn(itemCls, isActive ? 'text-sidebar-primary' : 'text-white/75 hover:text-white')}
        >
          {({ isActive }) => (
            <>
              <span className={cn('flex h-8 w-12 items-center justify-center rounded-full', isActive && 'bg-white/12')}>
                <item.icon className="size-5" aria-hidden />
              </span>
              <span className="line-clamp-2 text-center">{t(`nav.items.${item.key}.label`)}</span>
            </>
          )}
        </NavLink>
      ))}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <button type="button" className={cn(itemCls, 'text-white/75 hover:text-white')} aria-label={t('nav.openMenu')}>
            <span className="flex h-8 w-12 items-center justify-center">
              <Menu className="size-5" aria-hidden />
            </span>
            {t('nav.more')}
          </button>
        </SheetTrigger>
        <SheetContent side="left" className="glass-dark w-76 border-r p-0 text-white">
          <SheetTitle className="sr-only">{t('nav.menuTitle')}</SheetTitle>
          <SheetDescription className="sr-only">{t('app.tagline')}</SheetDescription>
          <div className="flex h-20 items-center px-5">
            <BrandMark />
          </div>
          <div className="flex-1 overflow-y-auto px-3 pb-6">
            <SidebarNav onNavigate={() => setOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </nav>
  )
}
