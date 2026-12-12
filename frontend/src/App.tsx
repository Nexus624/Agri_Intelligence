import type { JSX } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { HealthProvider } from '@/components/layout/HealthContext'
import { TooltipProvider } from '@/components/ui/tooltip'
import { LEGACY_REDIRECTS, NAV_ITEMS, type NavKey } from '@/config/navigation'
import { DatasetProvider } from '@/context/DatasetContext'
import { ModeProvider } from '@/context/ModeContext'
import { AdvancedPage } from '@/pages/AdvancedPage'
import { AlertsPage } from '@/pages/AlertsPage'
import { BestMarketPage } from '@/pages/BestMarketPage'
import { DataManagementPage } from '@/pages/DataManagementPage'
import { HelpPage } from '@/pages/HelpPage'
import { HomePage } from '@/pages/HomePage'
import { MarketPricesPage } from '@/pages/MarketPricesPage'
import { MyCropsPage } from '@/pages/MyCropsPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { PricePredictionPage } from '@/pages/PricePredictionPage'
import { ReportsPage } from '@/pages/ReportsPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { SimulationPage } from '@/pages/SimulationPage'
import { SupplyDemandPage } from '@/pages/SupplyDemandPage'
import '@/i18n'

/** One working page per navigation entry. */
const PAGES: Record<NavKey, () => JSX.Element> = {
  home: HomePage,
  myCrops: MyCropsPage,
  marketPrices: MarketPricesPage,
  pricePrediction: PricePredictionPage,
  bestMarket: BestMarketPage,
  supplyDemand: SupplyDemandPage,
  simulation: SimulationPage,
  alerts: AlertsPage,
  reports: ReportsPage,
  dataManagement: DataManagementPage,
  advanced: AdvancedPage,
  help: HelpPage,
  settings: SettingsPage,
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        {NAV_ITEMS.map((item) => {
          const Page = PAGES[item.key]
          return item.path === '/' ? (
            <Route key={item.key} index element={<Page />} />
          ) : (
            <Route key={item.key} path={item.path} element={<Page />} />
          )
        })}
        {Object.entries(LEGACY_REDIRECTS).map(([from, to]) => (
          <Route key={from} path={from} element={<Navigate to={to} replace />} />
        ))}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

export function Providers({ children }: { children: JSX.Element }) {
  return (
    <TooltipProvider>
      <ModeProvider>
        <HealthProvider>
          <DatasetProvider>{children}</DatasetProvider>
        </HealthProvider>
      </ModeProvider>
    </TooltipProvider>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Providers>
        <AppRoutes />
      </Providers>
    </BrowserRouter>
  )
}
