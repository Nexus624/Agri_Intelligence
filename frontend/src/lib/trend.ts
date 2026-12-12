export type Trend = 'up' | 'down' | 'flat'

/** Changes smaller than this (2%) are reported as "no significant change". */
export const SIGNIFICANT_CHANGE = 0.02

/**
 * Direction of price movement between two REAL observations.
 * Returns null when there is no previous observation — we never guess a trend.
 */
export function computeTrend(
  previous: number | null | undefined,
  latest: number,
  threshold = SIGNIFICANT_CHANGE,
): { trend: Trend; change: number } | null {
  if (previous == null || !Number.isFinite(previous) || previous <= 0 || !Number.isFinite(latest)) return null
  const change = (latest - previous) / previous
  if (change > threshold) return { trend: 'up', change }
  if (change < -threshold) return { trend: 'down', change }
  return { trend: 'flat', change }
}
