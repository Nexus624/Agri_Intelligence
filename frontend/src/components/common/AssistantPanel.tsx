import { Lightbulb, Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent } from '@/components/ui/card'
import type { CropId } from '@/config/catalog'
import type { IntelligenceRow } from '@/types/analytics'
import { FarmerAvatar } from './Illustrations'

/** Plain-language insights computed from the supply-demand results (rule-based, no external AI). */
// eslint-disable-next-line react-refresh/only-export-components
export function useInsights(rows: IntelligenceRow[] | null | undefined, crop: CropId): string[] {
  const { t } = useTranslation()
  if (!rows) return []
  const mine = rows.filter((r) => r.commodity === crop)
  const c = t(`crops.${crop}`)
  const out: string[] = []
  for (const r of mine) {
    const m = t(`markets.${r.market}`)
    if (r.status === 'surplus') out.push(t('assistant.insight.surplus', { crop: c, market: m }))
    if (r.status === 'shortage') out.push(t('assistant.insight.shortage', { crop: c, market: m }))
  }
  for (const r of mine) {
    const pct = r.expected_change_pct
    if (pct === null) continue
    const m = t(`markets.${r.market}`)
    if (pct >= 5) out.push(t('assistant.insight.rising', { crop: c, market: m, pct: `${pct.toFixed(0)}%` }))
    if (pct <= -5) out.push(t('assistant.insight.falling', { crop: c, market: m, pct: `${Math.abs(pct).toFixed(0)}%` }))
  }
  if (!out.length && mine.length) out.push(t('assistant.insight.calm', { crop: c }))
  return out.slice(0, 4)
}

/**
 * "Your Farm Intelligence Assistant": shows insights calculated by this app's backend
 * from the active dataset, plus general tips. It does NOT use any external generative-AI service.
 */
export function AssistantPanel({ insights, loading }: { insights?: string[]; loading?: boolean }) {
  const { t } = useTranslation()
  const tips = t('assistant.tips', { returnObjects: true }) as string[]
  return (
    <Card className="h-full overflow-hidden">
      <CardContent className="flex h-full flex-col gap-4">
        <div className="flex items-center gap-3">
          <FarmerAvatar decorative className="size-16" />
          <div>
            <h2 className="text-lg leading-tight font-semibold">{t('assistant.title')}</h2>
            <p className="text-muted-foreground text-sm">{t('assistant.subtitle')}</p>
          </div>
        </div>
        {insights && insights.length ? (
          <div>
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <Sparkles className="text-primary size-4" aria-hidden /> {t('assistant.insightsTitle')}
            </h3>
            <ul className="flex flex-col gap-2">
              {insights.map((s) => (
                <li key={s} className="bg-secondary text-secondary-foreground rounded-2xl rounded-tl-sm p-3 text-base">
                  {s}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="bg-secondary text-secondary-foreground rounded-2xl rounded-tl-sm p-4 text-base">{loading ? t('common.calculating') : t('assistant.noData')}</div>
        )}
        <div>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <Lightbulb className="text-sun-foreground size-4" aria-hidden /> {t('assistant.tipsTitle')}
          </h3>
          <ul className="flex flex-col gap-2">
            {tips.map((tip) => (
              <li key={tip} className="flex gap-2 rounded-xl bg-white/70 p-3 text-sm">
                <span className="bg-sun mt-1.5 size-2 shrink-0 rounded-full" aria-hidden />
                {tip}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-muted-foreground mt-auto text-xs">{t('assistant.disclaimer')}</p>
      </CardContent>
    </Card>
  )
}
