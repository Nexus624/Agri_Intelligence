import {
  BarChart3,
  Bell,
  BookOpen,
  Database,
  FileText,
  FlaskConical,
  Home,
  LineChart,
  Microscope,
  Scale,
  Settings,
  Sprout,
  Store,
  type LucideIcon,
} from 'lucide-react'

/**
 * Single source of truth for the app's pages: drives the sidebar, mobile nav,
 * router and page headers. Text comes from `nav.items.<key>` in the locale files.
 */
export type NavKey =
  | 'home'
  | 'myCrops'
  | 'marketPrices'
  | 'pricePrediction'
  | 'bestMarket'
  | 'supplyDemand'
  | 'simulation'
  | 'alerts'
  | 'reports'
  | 'dataManagement'
  | 'advanced'
  | 'help'
  | 'settings'

export interface NavItem {
  key: NavKey
  path: string
  icon: LucideIcon
  group: 'main' | 'tools'
  /** Shown in the phone's bottom bar (keep to 4). */
  mobilePrimary?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { key: 'home', path: '/', icon: Home, group: 'main', mobilePrimary: true },
  { key: 'myCrops', path: '/my-crops', icon: Sprout, group: 'main' },
  { key: 'marketPrices', path: '/market-prices', icon: BarChart3, group: 'main', mobilePrimary: true },
  { key: 'pricePrediction', path: '/price-prediction', icon: LineChart, group: 'main' },
  { key: 'bestMarket', path: '/best-market', icon: Store, group: 'main', mobilePrimary: true },
  { key: 'supplyDemand', path: '/supply-demand', icon: Scale, group: 'main' },
  { key: 'simulation', path: '/what-if', icon: FlaskConical, group: 'main' },
  { key: 'alerts', path: '/alerts', icon: Bell, group: 'main', mobilePrimary: true },
  { key: 'reports', path: '/reports', icon: FileText, group: 'tools' },
  { key: 'dataManagement', path: '/data', icon: Database, group: 'tools' },
  { key: 'advanced', path: '/advanced', icon: Microscope, group: 'tools' },
  { key: 'help', path: '/help', icon: BookOpen, group: 'tools' },
  { key: 'settings', path: '/settings', icon: Settings, group: 'tools' },
]

/** Older URLs (Phase 1 / 1.5) keep working. */
export const LEGACY_REDIRECTS: Record<string, string> = {
  '/market-intelligence': '/market-prices',
  '/forecasting': '/price-prediction',
  '/recommendations': '/best-market',
  '/simulator': '/what-if',
  '/data-management': '/data',
}

export const NAV_GROUPS: NavItem['group'][] = ['main', 'tools']

export function findNavItem(key: NavKey): NavItem {
  const item = NAV_ITEMS.find((n) => n.key === key)
  if (!item) throw new Error(`Unknown nav item: ${key}`)
  return item
}

export function matchNavItem(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((i) => (i.path === '/' ? pathname === '/' : pathname.startsWith(i.path)))
}
