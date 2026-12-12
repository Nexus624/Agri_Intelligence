import { useState } from 'react'
import { Megaphone, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { WHATS_NEW, markAllSeen, unseenCount } from '@/config/whatsNew'
import { cn } from '@/lib/utils'

/** "What's New" notification panel. Data-driven from config/whatsNew.ts. */
export function WhatsNewButton({ className }: { className?: string }) {
  const { t } = useTranslation()
  const tx = t as unknown as (key: string) => string
  const [open, setOpen] = useState(false)
  const [count, setCount] = useState(() => unseenCount())

  const toggle = () => {
    const next = !open
    setOpen(next)
    if (next) {
      markAllSeen()
      setCount(0)
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={t('whatsNew.open')}
        className={cn(
          'relative inline-flex size-9 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-[3px] focus-visible:ring-ring/60',
          className,
        )}
      >
        <Megaphone className="size-5" aria-hidden />
        {count > 0 && (
          <span className="bg-sun text-sun-foreground absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full text-[10px] font-bold">
            {count}
          </span>
        )}
      </button>
      {open && (
        <>
          <button type="button" aria-label={t('common.close')} className="fixed inset-0 z-30 cursor-default" onClick={() => setOpen(false)} />
          <div
            role="dialog"
            aria-label={t('whatsNew.title')}
            className="absolute top-full right-0 z-40 mt-2 w-[min(92vw,22rem)] rounded-2xl border bg-white p-3 text-slate-900 shadow-2xl"
          >
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-bold">{t('whatsNew.title')}</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label={t('common.close')} className="text-muted-foreground hover:text-foreground">
                <X className="size-4" aria-hidden />
              </button>
            </div>
            <ul className="flex max-h-[70vh] flex-col gap-2 overflow-y-auto">
              {WHATS_NEW.map((e) => (
                <li key={e.id} className="rounded-xl border bg-slate-50/70 p-3">
                  <div className="mb-1 flex items-center gap-2">
                    <span className="bg-primary/10 text-primary rounded-full px-2 py-0.5 text-[11px] font-bold">
                      {tx(`whatsNew.tags.${e.tag}`)}
                    </span>
                    <span className="text-muted-foreground text-xs tabular-nums">{e.date}</span>
                  </div>
                  <div className="text-sm font-semibold">{tx(`whatsNew.items.${e.id}.title`)}</div>
                  <p className="text-muted-foreground mt-0.5 text-sm">{tx(`whatsNew.items.${e.id}.body`)}</p>
                </li>
              ))}
            </ul>
            <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => setOpen(false)}>
              {t('common.close')}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
