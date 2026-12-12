import { useTranslation } from 'react-i18next'
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts'
import { MARKET_COLORS, type MarketId } from '@/config/catalog'
import type { Language } from '@/i18n'
import { formatCurrency, formatNumber } from '@/lib/format'
import type { ForecastPoint } from '@/types/analytics'

/** Shared, recessive chart styling. */
const AXIS = { stroke: '#94a3b8', fontSize: 12, tickLine: false } as const
const GRID = { stroke: '#e2e8f0', strokeDasharray: '0', vertical: false } as const
const TOOLTIP_STYLE = {
  contentStyle: { borderRadius: 12, border: '1px solid #e2e8f0', boxShadow: '0 8px 24px -12px rgb(0 0 0 / 0.35)', fontSize: 13 },
  labelStyle: { fontWeight: 600, color: '#0f172a' },
} as const

const shortDate = (iso: string, lang: Language) =>
  new Intl.DateTimeFormat(lang === 'kn' ? 'kn-IN' : 'en-IN', { day: 'numeric', month: 'short' }).format(new Date(iso))
const rupees = (v: number) => `₹${formatNumber(v, 0)}`

/** Recorded history (solid), prediction (dashed) and its likely range (band). Same price axis. */
export function PriceForecastChart({
  history,
  forecast,
  color = '#0f9d6b',
  height = 320,
}: {
  history: { date: string; price: number }[]
  forecast: ForecastPoint[]
  color?: string
  height?: number
}) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Language
  const last = history[history.length - 1]
  const data = [
    ...history.map((h) => ({ date: h.date, history: h.price })),
    ...forecast.map((f) => ({ date: f.date, forecast: f.price, band: [f.lower, f.upper] as [number, number] })),
  ]
  // Join the dashed prediction line to the last recorded point.
  if (last) Object.assign(data[history.length - 1], { forecast: last.price, band: [last.price, last.price] })
  return (
    <div role="img" aria-label={t('prediction.chartTitle')} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 10, right: 12, bottom: 0, left: 4 }}>
          <CartesianGrid {...GRID} />
          <XAxis dataKey="date" {...AXIS} tickFormatter={(d) => shortDate(d, lang)} minTickGap={28} />
          <YAxis {...AXIS} width={64} tickFormatter={rupees} domain={['auto', 'auto']} />
          <Tooltip
            {...TOOLTIP_STYLE}
            labelFormatter={(d) => shortDate(String(d), lang)}
            formatter={(v, name) =>
              Array.isArray(v) ? [`${rupees(Number(v[0]))} – ${rupees(Number(v[1]))}`, name] : [formatCurrency(Number(v)), name]
            }
          />
          <Legend wrapperStyle={{ fontSize: 13 }} />
          <Area dataKey="band" name={t('prediction.chart.range')} stroke="none" fill={color} fillOpacity={0.16} isAnimationActive={false} />
          <Line dataKey="history" name={t('prediction.chart.history')} stroke="#334155" strokeWidth={2} dot={false} isAnimationActive={false} />
          <Line
            dataKey="forecast"
            name={t('prediction.chart.forecast')}
            stroke={color}
            strokeWidth={2.5}
            strokeDasharray="6 4"
            dot={{ r: 3, fill: color }}
            isAnimationActive={false}
          />
          {last && <ReferenceLine x={last.date} stroke="#94a3b8" strokeDasharray="3 3" label={{ value: t('prediction.chart.lastRecord'), fontSize: 11, fill: '#64748b', position: 'insideTopLeft' }} />}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

/** One line per market (fixed market colours), e.g. price or arrival history. */
export function MarketLinesChart({
  points,
  markets,
  suffix = '',
  valueFormat = 'rupees',
  label,
  height = 300,
}: {
  points: Record<string, number | string | null | undefined>[]
  markets: MarketId[]
  suffix?: '' | '_arrival'
  valueFormat?: 'rupees' | 'qtl'
  label: string
  height?: number
}) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Language
  const fmt = valueFormat === 'rupees' ? rupees : (v: number) => formatNumber(v, 0)
  return (
    <div role="img" aria-label={label} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 10, right: 12, bottom: 0, left: 4 }}>
          <CartesianGrid {...GRID} />
          <XAxis dataKey="date" {...AXIS} tickFormatter={(d) => shortDate(String(d), lang)} minTickGap={28} />
          <YAxis {...AXIS} width={64} tickFormatter={fmt} domain={['auto', 'auto']} />
          <Tooltip
            {...TOOLTIP_STYLE}
            labelFormatter={(d) => shortDate(String(d), lang)}
            formatter={(v, name) => [valueFormat === 'rupees' ? formatCurrency(Number(v)) : `${formatNumber(Number(v), 0)} ${t('units.qtl')}`, name]}
          />
          <Legend wrapperStyle={{ fontSize: 13 }} />
          {markets.map((m) => (
            <Line
              key={m}
              dataKey={`${m}${suffix}`}
              name={t(`markets.${m}`)}
              stroke={MARKET_COLORS[m]}
              strokeWidth={2}
              dot={false}
              connectNulls
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Grouped bars per category with up to two measures sharing one unit. */
export function GroupedBars({
  data,
  bars,
  label,
  height = 280,
  format = (v: number) => formatNumber(v, 0),
}: {
  data: Record<string, string | number | null>[]
  bars: { key: string; name: string; color: string }[]
  label: string
  height?: number
  format?: (v: number) => string
}) {
  return (
    <div role="img" aria-label={label} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, bottom: 0, left: 4 }} barGap={2}>
          <CartesianGrid {...GRID} />
          <XAxis dataKey="name" {...AXIS} />
          <YAxis {...AXIS} width={64} tickFormatter={format} />
          <Tooltip {...TOOLTIP_STYLE} cursor={{ fill: 'rgb(15 23 42 / 0.05)' }} formatter={(v, name) => [format(Number(v)), name]} />
          {bars.length > 1 && <Legend wrapperStyle={{ fontSize: 13 }} />}
          {bars.map((b) => (
            <Bar key={b.key} dataKey={b.key} name={b.name} fill={b.color} radius={[4, 4, 0, 0]} maxBarSize={44} isAnimationActive={false} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Price against arrivals: one dot per day, coloured by market. */
export function PriceArrivalScatter({
  series,
  label,
  height = 300,
}: {
  series: { market: MarketId; points: { arrival: number; price: number }[] }[]
  label: string
  height?: number
}) {
  const { t } = useTranslation()
  return (
    <div role="img" aria-label={label} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 10, right: 12, bottom: 8, left: 4 }}>
          <CartesianGrid {...GRID} vertical />
          <XAxis type="number" dataKey="arrival" name={t('supplyDemand.supply')} {...AXIS} tickFormatter={(v) => formatNumber(v, 0)} unit={` ${t('units.qtl')}`} />
          <YAxis type="number" dataKey="price" {...AXIS} width={64} tickFormatter={rupees} domain={['auto', 'auto']} />
          <ZAxis range={[36, 36]} />
          <Tooltip {...TOOLTIP_STYLE} formatter={(v, name) => [name === 'price' ? formatCurrency(Number(v)) : formatNumber(Number(v), 0), name]} />
          <Legend wrapperStyle={{ fontSize: 13 }} />
          {series.map((s) => (
            <Scatter key={s.market} name={t(`markets.${s.market}`)} data={s.points} fill={MARKET_COLORS[s.market]} fillOpacity={0.55} isAnimationActive={false} />
          ))}
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  )
}
