import { CalendarDays, Minus, TrendingDown, TrendingUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { CropId, MarketId } from '@/config/catalog'
import type { Language } from '@/i18n'
import { formatCurrency, formatDate, formatNumber, formatPercent } from '@/lib/format'
import type { LatestPrice } from '@/types/analytics'
import { computeTrend } from '@/lib/trend'
import { cn } from '@/lib/utils'
import { CropIcon } from './CropIcon'
import { DataProvenanceBadge } from './DataProvenanceBadge'

export interface MarketPrice {
  crop: CropId
  market: MarketId
  /** Latest OBSERVED modal price, ₹ per quintal. */
  price: number
  /** Previous observed price for the same crop+market, if one exists. */
  previousPrice?: number | null
  observedOn: string
  isSynthetic?: boolean
  arrivalQtl?: number | null
  imputed?: boolean
}

// eslint-disable-next-line react-refresh/only-export-components
export function toMarketPrice(p: LatestPrice, isSynthetic: boolean): MarketPrice {
  return {
    crop: p.commodity,
    market: p.market,
    price: p.modal_price,
    previousPrice: p.previous_price,
    observedOn: p.date,
    isSynthetic,
    arrivalQtl: p.arrival_qtl,
    imputed: p.price_imputed,
  }
}

const TREND_STYLE = {
  up: { icon: TrendingUp, cls: 'bg-emerald-100 text-emerald-800' },
  down: { icon: TrendingDown, cls: 'bg-red-100 text-red-800' },
  flat: { icon: Minus, cls: 'bg-slate-100 text-slate-700' },
} as const

/**
 * Glass card for one observed market price. Renders only real observations passed
 * in by the caller; the trend appears only when a previous observation exists.
 */
export function MarketPriceCard({ data }: { data: MarketPrice }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Language
  const trend = computeTrend(data.previousPrice, data.price)
  const style = trend ? TREND_STYLE[trend.trend] : null

  return (
    <article className="glass flex flex-col gap-3 rounded-2xl p-4" aria-label={`${t(`crops.${data.crop}`)} — ${t(`markets.${data.market}`)}`}>
      <header className="flex items-center gap-3">
        <CropIcon crop={data.crop} className="size-11" />
        <div className="min-w-0 flex-1">
          <div className="text-lg leading-tight font-semibold">{t(`crops.${data.crop}`)}</div>
          <div className="text-muted-foreground text-sm">{t(`markets.${data.market}`)}</div>
        </div>
      </header>
      <div className="flex flex-wrap gap-1">
        {/* Synthetic records are never labelled "observed". */}
        <DataProvenanceBadge kind={data.isSynthetic ? 'synthetic' : 'observed'} />
      </div>
      <div>
        <div className="text-muted-foreground text-xs font-medium tracking-wide uppercase">{t('priceCard.latestPrice')}</div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-bold tabular-nums">{formatCurrency(data.price)}</span>
          <span className="text-muted-foreground text-sm">{t('units.perQuintalShort')}</span>
        </div>
      </div>
      {trend && style ? (
        <div className={cn('flex w-fit max-w-full flex-wrap items-center gap-x-1.5 rounded-xl px-3 py-1 text-sm font-medium', style.cls)}>
          <style.icon className="size-4" aria-hidden />
          {t(`priceCard.${trend.trend}`)}
          <span className="opacity-75">· {t('priceCard.change', { percent: formatPercent(trend.change) })}</span>
        </div>
      ) : (
        <div className="text-muted-foreground text-sm">{t('priceCard.noTrend')}</div>
      )}
      <footer className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 border-t pt-2 text-sm">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className="size-4" aria-hidden />
          {t('priceCard.observedOn', { date: formatDate(data.observedOn, lang) })}
        </span>
        {data.arrivalQtl !== null && data.arrivalQtl !== undefined && (
          <span>{t('priceCard.arrivals', { qty: formatNumber(data.arrivalQtl, 0) })}</span>
        )}
        {data.imputed && <span className="font-semibold text-amber-700">{t('priceCard.filled')}</span>}
      </footer>
    </article>
  )
}
