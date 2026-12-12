import { Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ILLUSTRATIONS } from '@/lib/assets'
import { AgriVoiceWidget } from './AgriVoiceWidget'
import { MobileBottomNav } from './MobileBottomNav'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

/**
 * Application frame. The landscape sits fixed behind everything under a deep
 * forest-green overlay, so it adds atmosphere without competing with content.
 */
export function AppShell() {
  const { t } = useTranslation()
  return (
    <div className="relative min-h-svh">
      <div aria-hidden className="fixed inset-0 -z-10 print:hidden">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${ILLUSTRATIONS.landscape})` }} />
        <div className="absolute inset-0 bg-[linear-gradient(160deg,oklch(0.2_0.05_155/0.9)_0%,oklch(0.24_0.06_155/0.86)_45%,oklch(0.17_0.045_160/0.94)_100%)]" />
        <div className="absolute -top-32 right-[-10%] size-[38rem] rounded-full bg-[oklch(0.85_0.15_85/0.12)] blur-3xl" />
        <div className="absolute bottom-[-20%] left-[10%] size-[40rem] rounded-full bg-[oklch(0.6_0.15_150/0.18)] blur-3xl" />
      </div>
      <a
        href="#main"
        className="focus:bg-sun focus:text-sun-foreground sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:px-4 focus:py-2"
      >
        {t('app.skipToContent')}
      </a>
      <Sidebar />
      <div className="lg:pl-68 print:pl-0">
        <Topbar />
        <main id="main" className="mx-auto w-full max-w-7xl px-4 pt-6 pb-28 sm:px-6 lg:py-8">
          <Outlet />
        </main>
      </div>
      <MobileBottomNav />
      <AgriVoiceWidget />
    </div>
  )
}
