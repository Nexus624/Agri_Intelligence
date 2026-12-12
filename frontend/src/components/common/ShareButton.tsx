import { useState } from 'react'
import { Download, Share2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import type { CropId } from '@/config/catalog'
import type { LatestPrice } from '@/types/analytics'

const W = 1080
const H = 1350

/**
 * Creates a clean, downloadable price card (PNG) on the device. Nothing is uploaded and no social
 * network is called: the farmer saves the image and shares it in any app, including Instagram.
 */
export function ShareButton({ crop, prices }: { crop: CropId; prices: LatestPrice[] }) {
  const { t } = useTranslation()
  const [busy, setBusy] = useState(false)

  const draw = async () => {
    setBusy(true)
    try {
      const canvas = document.createElement('canvas')
      canvas.width = W
      canvas.height = H
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      const gradient = ctx.createLinearGradient(0, 0, 0, H)
      gradient.addColorStop(0, '#14532d')
      gradient.addColorStop(1, '#052e16')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, W, H)

      ctx.fillStyle = 'rgba(220,252,231,0.12)'
      ctx.beginPath()
      ctx.arc(W - 90, 140, 240, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = '#dcfce7'
      ctx.font = 'bold 40px Inter, Arial, sans-serif'
      ctx.fillText('AGRI INTELLIGENCE', 72, 118)
      ctx.fillStyle = '#86efac'
      ctx.font = '500 30px Inter, Arial, sans-serif'
      ctx.fillText(t('share.subtitle'), 72, 166)

      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 78px Inter, Arial, sans-serif'
      ctx.fillText(t(`crops.${crop}`), 72, 300)

      const date = prices[0]?.date
      ctx.fillStyle = '#bbf7d0'
      ctx.font = '400 30px Inter, Arial, sans-serif'
      ctx.fillText(`${t('share.latestPrices')}${date ? ` · ${date}` : ''}`, 72, 350)

      let y = 480
      for (const p of prices.slice(0, 3)) {
        ctx.fillStyle = 'rgba(255,255,255,0.08)'
        ctx.beginPath()
        ctx.roundRect(72, y - 70, W - 144, 130, 28)
        ctx.fill()
        ctx.fillStyle = '#ffffff'
        ctx.font = '600 44px Inter, Arial, sans-serif'
        ctx.fillText(t(`markets.${p.market}`), 112, y - 12)
        ctx.fillStyle = '#fde68a'
        ctx.font = 'bold 56px Inter, Arial, sans-serif'
        ctx.textAlign = 'right'
        ctx.fillText(`₹${Math.round(p.modal_price).toLocaleString('en-IN')}`, W - 112, y - 4)
        ctx.textAlign = 'left'
        ctx.fillStyle = '#bbf7d0'
        ctx.font = '400 26px Inter, Arial, sans-serif'
        ctx.fillText(
          p.arrival_qtl === null
            ? t('share.perQuintal')
            : `${t('share.perQuintal')} · ${Math.round(p.arrival_qtl)} ${t('units.qtl')}`,
          112,
          y + 34,
        )
        y += 170
      }

      ctx.fillStyle = 'rgba(255,255,255,0.65)'
      ctx.font = '400 26px Inter, Arial, sans-serif'
      ctx.fillText(t('share.footnote'), 72, H - 96)
      ctx.fillStyle = '#86efac'
      ctx.fillText(t('share.source'), 72, H - 56)

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `agri-intelligence-${crop}.png`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button variant="outline" size="sm" onClick={() => void draw()} disabled={busy || prices.length === 0}>
      {busy ? <Download className="animate-pulse" /> : <Share2 />}
      {t('share.download')}
    </Button>
  )
}
