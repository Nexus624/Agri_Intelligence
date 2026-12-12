import { useTranslation } from 'react-i18next'
import { STATUS_COLORS } from '@/config/catalog'
import { LOCATION_IDS, type LocationId, type MarketId } from '@/config/catalog'
import { formatNumber } from '@/lib/format'
import type { IntelligenceRow } from '@/types/analytics'

/** Approximate town coordinates (same as backend catalogue) for a simple schematic map. */
const COORDS: Record<LocationId, [number, number]> = {
  hubballi: [15.3647, 75.124],
  bengaluru: [12.9716, 77.5946],
  belagavi: [15.8497, 74.4977],
  dharwad: [15.4589, 75.0078],
  haveri: [14.7951, 75.3991],
  gadag: [15.4315, 75.6355],
  davanagere: [14.4644, 75.9218],
  tumakuru: [13.3379, 77.1173],
  kolar: [13.1362, 78.1292],
  chikkaballapur: [13.4355, 77.7315],
}
const W = 520
const H = 440
const LAT = [12.6, 16.2]
const LON = [74.1, 78.5]
const x = (lon: number) => ((lon - LON[0]) / (LON[1] - LON[0])) * (W - 60) + 30
const y = (lat: number) => H - (((lat - LAT[0]) / (LAT[1] - LAT[0])) * (H - 60) + 30)

/** Schematic (not to-scale cartography) map of the markets and nearby towns. */
export function MarketMap({ rows }: { rows: IntelligenceRow[] }) {
  const { t } = useTranslation()
  const byMarket = new Map<MarketId, IntelligenceRow>(rows.map((r) => [r.market, r]))
  const maxSupply = Math.max(1, ...rows.map((r) => r.supply_qtl_per_day ?? 0))
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t('advanced.mapTitle')} className="h-auto w-full rounded-xl bg-[#eef6ee]">
      {[...byMarket.keys()].map((m) => (
        <line
          key={`l-${m}`}
          x1={x(COORDS.hubballi[1])}
          y1={y(COORDS.hubballi[0])}
          x2={x(COORDS[m][1])}
          y2={y(COORDS[m][0])}
          stroke="#cbd5e1"
          strokeDasharray="4 4"
        />
      ))}
      {LOCATION_IDS.map((id) => {
        const [lat, lon] = COORDS[id]
        const row = byMarket.get(id as MarketId)
        if (!row) {
          return (
            <g key={id}>
              <circle cx={x(lon)} cy={y(lat)} r={4} fill="#94a3b8" />
              <text x={x(lon) + 7} y={y(lat) + 4} fontSize={12} fill="#475569">
                {t(`locations.${id}`)}
              </text>
            </g>
          )
        }
        const r = 12 + 22 * Math.sqrt((row.supply_qtl_per_day ?? 0) / maxSupply)
        return (
          <g key={id}>
            <circle cx={x(lon)} cy={y(lat)} r={r} fill={STATUS_COLORS[row.status]} fillOpacity={0.25} stroke={STATUS_COLORS[row.status]} strokeWidth={2} />
            <circle cx={x(lon)} cy={y(lat)} r={4} fill="#0f172a" />
            <text x={x(lon)} y={y(lat) - r - 18} textAnchor="middle" fontSize={14} fontWeight={700} fill="#0f172a">
              {t(`markets.${row.market}`)}
            </text>
            <text x={x(lon)} y={y(lat) - r - 4} textAnchor="middle" fontSize={12} fill="#334155">
              {t(`supplyDemand.status.${row.status}`)} · {formatNumber(row.supply_qtl_per_day ?? 0, 0)} {t('units.qtlPerDay')}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
