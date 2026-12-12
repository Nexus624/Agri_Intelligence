import { useState, type FormEvent } from 'react'
import { Bot, Lightbulb, Send, Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { CropIcon } from '@/components/common/CropIcon'
import type { CropId } from '@/config/catalog'
import { api, describeError } from '@/lib/api'
import type { AssistantReply, IntelligenceRow } from '@/types/analytics'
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

interface ChatMessage {
  role: 'user' | 'bot'
  text: string
  facts?: { label: string; value: string }[]
  provenance?: AssistantReply['provenance']
  disclaimer?: string
}

/**
 * "Your Farm Intelligence Assistant": rule-based answers calculated by this app's backend from the
 * active dataset. It does NOT use any external generative-AI service and never invents prices.
 */
export function AssistantPanel({
  insights,
  loading,
  crop,
}: {
  insights?: string[]
  loading?: boolean
  crop?: CropId
}) {
  const { t } = useTranslation()
  // Keys from the backend are dynamic, so they bypass the literal key type.
  const tx = t as unknown as (key: string, params?: Record<string, string | number>) => string
  const tips = t('assistant.tips', { returnObjects: true }) as string[]
  const suggestions = t('chatbot.suggestions', { returnObjects: true }) as string[]
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  const ask = async (question: string) => {
    const clean = question.trim()
    if (!clean || busy) return
    setMessages((m) => [...m, { role: 'user', text: clean }])
    setText('')
    setBusy(true)
    try {
      const reply = await api.ask({ question: clean, commodity: crop })
      setMessages((m) => [
        ...m,
        {
          role: 'bot',
          text: tx(reply.answer.key, reply.answer.params ?? {}),
          facts: reply.facts,
          provenance: reply.provenance,
          disclaimer: reply.disclaimer,
        },
      ])
    } catch (e) {
      setMessages((m) => [...m, { role: 'bot', text: describeError(e).serverMessage ?? t('errors.unknown') }])
    } finally {
      setBusy(false)
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    void ask(text)
  }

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

        <div>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <Bot className="text-primary size-4" aria-hidden /> {t('chatbot.title')}
          </h3>
          <div className="flex max-h-72 flex-col gap-2 overflow-y-auto rounded-2xl border bg-white/70 p-3">
            {messages.length === 0 && (
              <p className="text-muted-foreground flex items-center gap-2 text-sm">
                <CropIcon crop={crop ?? 'tomato'} className="size-6" /> {t('chatbot.intro')}
              </p>
            )}
            {messages.map((m, i) => (
              <div
                key={`${m.role}-${i}`}
                className={
                  m.role === 'user'
                    ? 'self-end rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-sm text-white'
                    : 'self-start rounded-2xl rounded-bl-sm bg-secondary px-3 py-2 text-sm text-secondary-foreground'
                }
              >
                <p>{m.text}</p>
                {m.provenance === 'forecast' && (
                  <span className="mt-1 inline-block rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                    {t('provenance.forecast.label')}
                  </span>
                )}
                {m.facts && m.facts.length > 0 && (
                  <dl className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs opacity-90">
                    {m.facts.map((f) => (
                      <div key={f.label} className="flex gap-1">
                        <dt>{tx(f.label)}:</dt>
                        <dd className="font-semibold">{f.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {m.disclaimer && <p className="mt-1 text-[11px] italic opacity-80">{tx(m.disclaimer)}</p>}
              </div>
            ))}
            {busy && <p className="text-muted-foreground text-sm">{t('chatbot.thinking')}</p>}
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => void ask(s)}
                disabled={busy}
                className="rounded-full border bg-white/80 px-2.5 py-1 text-xs font-medium hover:border-primary/50 disabled:opacity-60"
              >
                {s}
              </button>
            ))}
          </div>

          <form onSubmit={onSubmit} className="mt-2 flex gap-2">
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t('chatbot.placeholder')}
              aria-label={t('chatbot.placeholder')}
              maxLength={500}
            />
            <button
              type="submit"
              disabled={busy || !text.trim()}
              aria-label={t('chatbot.send')}
              className="bg-primary text-primary-foreground inline-flex size-10 shrink-0 items-center justify-center rounded-xl disabled:opacity-50"
            >
              <Send className="size-4" aria-hidden />
            </button>
          </form>
          <p className="text-muted-foreground mt-2 text-xs">{t('chatbot.privacy')}</p>
        </div>

        {insights && insights.length ? (
          <div>
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <Sparkles className="text-primary size-4" aria-hidden /> {t('assistant.insightsTitle')}
            </h3>
            <ul className="flex flex-col gap-2">
              {insights.map((s) => (
                <li key={s} className="rounded-2xl rounded-tl-sm bg-secondary p-3 text-sm text-secondary-foreground">
                  {s}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="rounded-2xl rounded-tl-sm bg-secondary p-4 text-sm text-secondary-foreground">
            {loading ? t('common.calculating') : t('assistant.noData')}
          </div>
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
