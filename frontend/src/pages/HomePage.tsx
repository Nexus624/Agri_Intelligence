import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Bell, LineChart, Store, Tag } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { AlertCard } from '@/components/common/AlertCard'
import { AssistantPanel, useInsights } from '@/components/common/AssistantPanel'
import { ChangeText } from '@/components/common/Badges'
import { CropPicker } from '@/components/common/CropPicker'
import { DataGate } from '@/components/common/DataGate'
import { FarmerAvatar, FarmerFigure } from '@/components/common/Illustrations'
import { MarketPriceCard, toMarketPrice } from '@/components/common/MarketPriceCard'
import { QueryView } from '@/components/common/QueryView'
import { SellForm } from '@/components/common/SellForm'
import { Section } from '@/components/common/Section'
import { Button } from '@/components/ui/button'
import { type CropId } from '@/config/catalog'
import { findNavItem, type NavKey } from '@/config/navigation'
import { useApiQuery } from '@/hooks/useApiQuery'
import { api } from '@/lib/api'
import { ILLUSTRATIONS } from '@/lib/assets'
import { formatCurrency, formatNumber } from '@/lib/format'
import { loadLastSellRequest, loadPreferences } from '@/lib/preferences'
import { sellRequestToParams } from '@/lib/validation'

function MoreLink({ to, children }: { to: NavKey; children: ReactNode }) {
  return (
    <Button asChild variant="outline" size="sm">
      <Link to={findNavItem(to).path}>
        {children} <ArrowRight />
      </Link>
    </Button>
  )
}

function Hero() {
  const { t } = useTranslation()
  return (
    <section className="relative isolate overflow-hidden rounded-[1.75rem] border border-white/15 shadow-2xl" aria-labelledby="hero-title">
      <div aria-hidden className="absolute inset-0 -z-10 bg-cover bg-[70%_center]" style={{ backgroundImage: `url(${ILLUSTRATIONS.landscape})` }} />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,oklch(0.2_0.06_155/0.82)_0%,oklch(0.22_0.06_155/0.65)_60%,oklch(0.2_0.06_155/0.55)_100%)] md:bg-[linear-gradient(90deg,oklch(0.18_0.06_155/0.9)_0%,oklch(0.2_0.06_155/0.72)_42%,oklch(0.2_0.06_155/0.08)_72%)]" />
      <FarmerFigure className="absolute right-[3%] bottom-0 -z-10 hidden h-[86%] max-h-[470px] md:block" />
      <img aria-hidden alt="" src={ILLUSTRATIONS.cropsForeground} className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 w-full select-none" />
      <div className="grid gap-6 p-5 pb-16 sm:p-8 sm:pb-20 md:grid-cols-[minmax(0,1fr)_minmax(0,0.75fr)] lg:p-10 lg:pb-24">
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-4">
            <FarmerAvatar decorative className="size-16 md:hidden" />
            <div>
              <h1 id="hero-title" className="text-3xl font-extrabold tracking-tight text-white drop-shadow sm:text-4xl lg:text-5xl">
                {t('home.hero.greeting')}
              </h1>
              <p className="text-sidebar-primary mt-2 text-xl font-semibold sm:text-2xl">{t('home.hero.subtitle')}</p>
            </div>
          </div>
          <p className="max-w-xl text-base text-white/85 sm:text-lg">{t('home.hero.helper')}</p>
          <div className="max-w-xl">
            <SellForm />
          </div>
        </div>
      </div>
    </section>
  )
}

function Dashboard({ version, synthetic }: { version: number; synthetic: boolean }) {
  const { t } = useTranslation()
  const [crop, setCrop] = useState<CropId>(() => loadPreferences().crops[0] ?? 'tomato')
  const prices = useApiQuery(() => api.prices(crop), [crop, version])
  const intel = useApiQuery(() => api.intelligence(), [version])
  const compare = useApiQuery(() => api.compare(crop, 7), [crop, version])
  const insights = useInsights(intel.data?.rows, crop)
  const lastSearch = loadLastSellRequest()
  const alerts = (intel.data?.alerts ?? []).filter((a) => a.commodity === crop)

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="glass rounded-2xl p-1">
          <CropPicker value={crop} onChange={setCrop} />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Section className="lg:col-span-2" icon={<Tag className="size-5" />} title={t('home.prices.title')} subtitle={t('home.prices.subtitle')} actions={<MoreLink to="marketPrices">{t('home.prices.viewAll')}</MoreLink>}>
          <QueryView q={prices}>
            {(d) => (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {d.prices.map((p) => (
                  <MarketPriceCard key={`${p.commodity}-${p.market}`} data={toMarketPrice(p, synthetic)} />
                ))}
              </div>
            )}
          </QueryView>
        </Section>
        <AssistantPanel insights={insights} loading={intel.loading} crop={crop} />
      </div>
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        <Section icon={<Store className="size-5" />} title={t('home.best.title')} subtitle={t('home.best.subtitle')}>
          {lastSearch ? (
            <div className="flex flex-col gap-3">
              <div className="text-muted-foreground text-sm font-medium">{t('home.best.lastSearch')}</div>
              <p className="text-base font-semibold">
                {t('bestMarket.requestSummary', {
                  quantity: formatNumber(lastSearch.quantity),
                  crop: t(`crops.${lastSearch.crop}`),
                  market: t(`locations.${lastSearch.market}`),
                })}
              </p>
              <Button asChild variant="outline" size="lg" className="self-start">
                <Link to={`${findNavItem('bestMarket').path}?${sellRequestToParams(lastSearch)}`}>
                  {t('home.best.view')} <ArrowRight />
                </Link>
              </Button>
            </div>
          ) : (
            <p className="text-muted-foreground text-base">{t('home.best.empty')}</p>
          )}
        </Section>
        <Section icon={<LineChart className="size-5" />} title={t('home.trend.title')} subtitle={t('home.trend.subtitle')} actions={<MoreLink to="pricePrediction">{t('home.trend.viewAll')}</MoreLink>}>
          <QueryView q={compare} slow>
            {(d) => (
              <ul className="flex flex-col gap-2">
                {d.markets.map((m) => (
                  <li key={m.market} className="flex items-center justify-between gap-2 rounded-xl bg-white/70 px-3 py-2">
                    <span className="font-medium">{t(`markets.${m.market}`)}</span>
                    {m.available && m.end ? (
                      <span className="flex items-center gap-2">
                        <span className="tabular-nums">{formatCurrency(m.end.price)}</span>
                        <ChangeText pct={m.change_pct} className="text-sm" />
                      </span>
                    ) : (
                      <span className="text-muted-foreground text-sm">{t('prediction.compare.unavailable')}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </QueryView>
        </Section>
        <Section className="md:col-span-2 xl:col-span-1" icon={<Bell className="size-5" />} title={t('home.alerts.title')} subtitle={t('home.alerts.subtitle')} actions={<MoreLink to="alerts">{t('home.alerts.viewAll')}</MoreLink>}>
          <QueryView q={intel} slow>
            {() =>
              alerts.length ? (
                <div className="flex flex-col gap-2">
                  {alerts.slice(0, 3).map((a) => (
                    <AlertCard key={a.id} alert={a} compact />
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-base">{t('home.alerts.none')}</p>
              )
            }
          </QueryView>
        </Section>
      </div>
    </>
  )
}

export function HomePage() {
  return (
    <div className="flex flex-col gap-6">
      <Hero />
      <DataGate>{(active, version) => <Dashboard version={version} synthetic={active.source_type === 'synthetic'} />}</DataGate>
    </div>
  )
}
