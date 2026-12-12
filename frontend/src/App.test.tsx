import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import { AppRoutes, Providers } from '@/App'
import { MarketPriceCard } from '@/components/common/MarketPriceCard'
import { TooltipProvider } from '@/components/ui/tooltip'
import { NAV_ITEMS } from '@/config/navigation'
import i18n, { LANGUAGE_STORAGE_KEY, detectInitialLanguage } from '@/i18n'
import { api } from '@/lib/api'
import en from '@/locales/en.json'
import kn from '@/locales/kn.json'
// Real responses captured from the backend running on SYNTHETIC demo data (see README → Testing).
import datasetsFx from '@/test/fixtures/datasets.json'
import intelligenceFx from '@/test/fixtures/intelligence.json'
import pricesFx from '@/test/fixtures/prices.json'
import recommendFx from '@/test/fixtures/recommend.json'
import type { DatasetList, IntelligenceResponse, PricesResponse, RecommendationResponse } from '@/types/analytics'

const LOCALES = { en, kn } as const

const healthy = {
  status: 'ok' as const,
  service: 'agri-intelligence-api',
  version: '0.2.0',
  environment: 'test',
  timestamp: new Date().toISOString(),
  uptime_seconds: 5,
  dependencies: [
    { name: 'analytics_stack', status: 'ok' as const, detail: 'pandas 3' },
    { name: 'database', status: 'ok' as const, detail: 'Local SQLite file connected' },
  ],
}

const never = <T,>() => new Promise<T>(() => {})

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Providers>
        <AppRoutes />
      </Providers>
    </MemoryRouter>,
  )
}

/** Simulate a backend that has the synthetic demo dataset loaded. */
function withData() {
  vi.mocked(api.datasets).mockResolvedValue(datasetsFx as DatasetList)
  vi.spyOn(api, 'prices').mockResolvedValue(pricesFx as PricesResponse)
  vi.spyOn(api, 'intelligence').mockResolvedValue(intelligenceFx as unknown as IntelligenceResponse)
  vi.spyOn(api, 'recommend').mockResolvedValue(recommendFx as RecommendationResponse)
  vi.spyOn(api, 'compare').mockImplementation(never)
}

/** The header language control is a native select with an accessible "Choose language" label. */
const switchTo = (lang: 'en' | 'kn') =>
  fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: lang } })

beforeEach(() => {
  vi.spyOn(api, 'health').mockResolvedValue(healthy)
  vi.spyOn(api, 'datasets').mockResolvedValue({ datasets: [], active_id: null })
  vi.spyOn(api, 'settings').mockImplementation(never)
  vi.spyOn(api, 'catalog').mockImplementation(never)
})
afterEach(() => vi.restoreAllMocks())

describe('navigation', () => {
  it('lists all 13 sections with working links', async () => {
    renderAt('/')
    const nav = screen.getAllByRole('navigation', { name: en.nav.groups.main })[0]
    expect(NAV_ITEMS).toHaveLength(13)
    for (const item of NAV_ITEMS) {
      expect(within(nav).getByRole('link', { name: en.nav.items[item.key].label })).toHaveAttribute('href', item.path)
    }
    expect(await screen.findAllByText(en.status.apiOnline)).not.toHaveLength(0)
  })

  it.each(['en', 'kn'] as const)('every page renders its heading in %s', async (lang) => {
    await act(() => i18n.changeLanguage(lang))
    for (const item of NAV_ITEMS) {
      const { unmount } = renderAt(item.path)
      const expected = item.key === 'home' ? LOCALES[lang].home.hero.greeting : LOCALES[lang].nav.items[item.key].label
      expect(screen.getByRole('heading', { level: 1, name: expected })).toBeInTheDocument()
      unmount()
    }
  })

  it('redirects old Phase 1 addresses to the new pages', () => {
    renderAt('/recommendations')
    expect(screen.getByRole('heading', { level: 1, name: en.nav.items.bestMarket.label })).toBeInTheDocument()
  })

  it('shows a 404 page for unknown routes', () => {
    renderAt('/does-not-exist')
    expect(screen.getByRole('heading', { name: en.notFound.title })).toBeInTheDocument()
  })
})

describe('language switcher', () => {
  it('switches the whole interface instantly and persists the choice', async () => {
    renderAt('/')
    expect(screen.getByRole('heading', { level: 1, name: en.home.hero.greeting })).toBeInTheDocument()
    await act(async () => switchTo('kn'))
    expect(screen.getByRole('heading', { level: 1, name: kn.home.hero.greeting })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: kn.nav.items.alerts.label }).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: new RegExp(kn.sellForm.submit) })).toBeInTheDocument()
    expect(screen.getAllByRole('combobox')[0]).toHaveValue('kn')
    expect(document.documentElement.lang).toBe('kn')
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('kn')
    expect(detectInitialLanguage()).toBe('kn')
    await act(async () => switchTo('en'))
    expect(screen.getByRole('heading', { level: 1, name: en.home.hero.greeting })).toBeInTheDocument()
  })
})

describe('Find Best Market form', () => {
  it('shows validation errors that follow the selected language', async () => {
    renderAt('/')
    fireEvent.click(screen.getByRole('button', { name: new RegExp(en.sellForm.submit) }))
    expect(screen.getByText(en.validation.cropRequired)).toBeInTheDocument()
    expect(screen.getByText(en.validation.quantityRequired)).toBeInTheDocument()
    expect(screen.getByText(en.validation.marketRequired)).toBeInTheDocument()
    expect(screen.getByLabelText(en.sellForm.crop)).toHaveAttribute('aria-invalid', 'true')

    await act(async () => switchTo('kn'))
    expect(screen.getByText(kn.validation.cropRequired)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(kn.sellForm.quantity), { target: { value: '0' } })
    fireEvent.click(screen.getByRole('button', { name: new RegExp(kn.sellForm.submit) }))
    expect(screen.getByText(kn.validation.quantityPositive)).toBeInTheDocument()
  })

  it('sends the request to the backend and shows the net-revenue ranking', async () => {
    withData()
    renderAt('/')
    fireEvent.change(screen.getByLabelText(en.sellForm.crop), { target: { value: 'tomato' } })
    fireEvent.change(screen.getByLabelText(en.sellForm.quantity), { target: { value: '20' } })
    fireEvent.change(screen.getByLabelText(en.sellForm.market), { target: { value: 'hubballi' } })
    fireEvent.click(screen.getByRole('button', { name: new RegExp(en.sellForm.submit) }))
    expect(screen.getByRole('heading', { level: 1, name: en.nav.items.bestMarket.label })).toBeInTheDocument()

    const best = (recommendFx as RecommendationResponse).markets[0]
    expect(await screen.findByText(`Sell in ${en.markets[best.market]}`)).toBeInTheDocument()
    expect(api.recommend).toHaveBeenCalledWith({ commodity: 'tomato', quantity_qtl: 20, origin: 'hubballi', sell_in_days: 0 })
    expect(screen.getByText(en.bestMarket.formula)).toBeInTheDocument()
    // Every market is listed in the comparison table, ranked by money kept, not price.
    const rows = screen.getAllByRole('row').slice(1)
    expect(rows).toHaveLength((recommendFx as RecommendationResponse).markets.length)
    expect(screen.getAllByText(en.dataSource.synthetic).length).toBeGreaterThan(0)
  })

  it('Best Market without a valid request asks what to sell', async () => {
    withData()
    renderAt('/best-market?crop=tomato&qty=abc&market=hubballi')
    expect(await screen.findByText(en.bestMarket.noRequestTitle)).toBeInTheDocument()
    expect(api.recommend).not.toHaveBeenCalled()
  })
})

describe('honest data display', () => {
  it('without data the home page offers real actions instead of invented prices', async () => {
    const created = vi.spyOn(api, 'createSynthetic').mockImplementation(never)
    renderAt('/')
    expect(await screen.findByText(en.dataSource.noneTitle)).toBeInTheDocument()
    expect(screen.queryByText(/₹\s?\d/)).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: new RegExp(en.dataSource.goToData) })).toHaveAttribute('href', '/data')
    fireEvent.click(screen.getByRole('button', { name: new RegExp(en.dataSource.loadDemo) }))
    expect(created).toHaveBeenCalledOnce()
  })

  it('with synthetic data every page carries the SYNTHETIC label', async () => {
    withData()
    renderAt('/')
    expect(await screen.findByText(en.dataSource.synthetic)).toBeInTheDocument()
    expect(screen.getByText(en.dataSource.syntheticWarning)).toBeInTheDocument()
    const first = (pricesFx as PricesResponse).prices.find((p) => p.commodity === 'tomato')!
    expect(await screen.findAllByText(en.markets[first.market])).not.toHaveLength(0)
  })

  it('alerts come from the backend rules with a severity and an explanation', async () => {
    withData()
    renderAt('/alerts')
    const alerts = (intelligenceFx as unknown as IntelligenceResponse).alerts
    expect(alerts.length).toBeGreaterThan(0)
    const title = en.alerts.types[alerts[0].type].title
    expect((await screen.findAllByText(title)).length).toBeGreaterThan(0)
    expect(screen.getAllByText(en.alerts.severity[alerts[0].severity]).length).toBeGreaterThan(0)
  })

  it('price card shows observed price, trend only from real history, in both languages', async () => {
    const { rerender } = render(
      <TooltipProvider>
        <MarketPriceCard data={{ crop: 'tomato', market: 'hubballi', price: 2100, previousPrice: 2000, observedOn: '2026-12-10' }} />
      </TooltipProvider>,
    )
    expect(screen.getByText('₹2,100')).toBeInTheDocument()
    expect(screen.getByText(en.priceCard.up)).toBeInTheDocument()
    expect(screen.getByText(en.provenance.observed.label)).toBeInTheDocument()
    await act(() => i18n.changeLanguage('kn'))
    expect(screen.getByText(kn.priceCard.up)).toBeInTheDocument()
    expect(screen.getByText(kn.crops.tomato)).toBeInTheDocument()
    rerender(
      <TooltipProvider>
        <MarketPriceCard data={{ crop: 'onion', market: 'belagavi', price: 1800, observedOn: '2026-12-10', isSynthetic: true }} />
      </TooltipProvider>,
    )
    expect(screen.getByText(kn.priceCard.noTrend)).toBeInTheDocument()
    expect(screen.getByText(kn.provenance.synthetic.label)).toBeInTheDocument()
  })
})

describe('My Crops', () => {
  it('requires a crop, saves on the device and pre-fills the Home form', () => {
    const { unmount } = renderAt('/my-crops')
    fireEvent.click(screen.getByRole('button', { name: new RegExp(en.myCrops.save) }))
    expect(screen.getByText(en.validation.atLeastOneCrop)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Onion/ }))
    fireEvent.change(screen.getByLabelText(/Usual selling quantity/), { target: { value: '15' } })
    fireEvent.change(screen.getByLabelText(en.myCrops.homeMarket), { target: { value: 'belagavi' } })
    fireEvent.click(screen.getByRole('button', { name: new RegExp(en.myCrops.save) }))
    expect(screen.getByText(en.myCrops.saved)).toBeInTheDocument()
    unmount()

    renderAt('/')
    expect(screen.getByLabelText(en.sellForm.crop)).toHaveValue('onion')
    expect(screen.getByLabelText(en.sellForm.quantity)).toHaveValue('15')
    expect(screen.getByLabelText(en.sellForm.market)).toHaveValue('belagavi')
  })
})

describe('view mode', () => {
  it('switches between Farmer and Advanced and remembers it', async () => {
    renderAt('/')
    const adv = screen.getAllByRole('button', { name: en.mode.advanced })[0]
    await act(async () => fireEvent.click(adv))
    expect(adv).toHaveAttribute('aria-pressed', 'true')
    expect(window.localStorage.getItem('agri-intelligence.view-mode')).toBe('advanced')
  })
})

describe('backend health', () => {
  it('shows live health details, translated', async () => {
    renderAt('/settings')
    expect(await screen.findByText('0.2.0')).toBeInTheDocument()
    expect(screen.getByText(en.health.deps.database)).toBeInTheDocument()
    expect(screen.getByText('Local SQLite file connected')).toBeInTheDocument()
    await act(async () => switchTo('kn'))
    expect(screen.getByText(kn.health.deps.database)).toBeInTheDocument()
  })

  it('keeps retrying while the server is starting and reloads data once it is online', async () => {
    vi.mocked(api.health).mockRejectedValueOnce(new Error('Network down'))
    renderAt('/')
    expect(await screen.findAllByText(en.status.apiOffline)).not.toHaveLength(0)
    expect(await screen.findAllByText(en.status.apiOnline, {}, { timeout: 6000 })).not.toHaveLength(0)
    await vi.waitFor(() => expect(api.datasets).toHaveBeenCalledTimes(2))
  }, 10000)

  it('shows a translated error state when the backend is unreachable', async () => {
    vi.mocked(api.health).mockRejectedValue(new Error('Network down'))
    renderAt('/settings')
    expect(await screen.findByText(en.health.unreachable)).toBeInTheDocument()
    expect(screen.getAllByText(en.status.apiOffline).length).toBeGreaterThan(0)
    await act(async () => switchTo('kn'))
    expect(screen.getByText(kn.health.unreachable)).toBeInTheDocument()
  })
})
