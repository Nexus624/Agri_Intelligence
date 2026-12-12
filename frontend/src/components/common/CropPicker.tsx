import { useTranslation } from 'react-i18next'
import { Segmented } from '@/components/ui/segmented'
import { CROP_IDS, MARKET_IDS, type CropId, type MarketId } from '@/config/catalog'
import { CropIcon } from './CropIcon'

export function CropPicker({ value, onChange, size }: { value: CropId; onChange: (c: CropId) => void; size?: 'sm' | 'md' }) {
  const { t } = useTranslation()
  return (
    <Segmented
      label={t('pickers.crop')}
      value={value}
      onChange={onChange}
      size={size}
      options={CROP_IDS.map((c) => ({
        value: c,
        label: (
          <>
            <CropIcon crop={c} className="size-6" /> {t(`crops.${c}`)}
          </>
        ),
      }))}
    />
  )
}

export function MarketPicker({ value, onChange, size }: { value: MarketId; onChange: (m: MarketId) => void; size?: 'sm' | 'md' }) {
  const { t } = useTranslation()
  return (
    <Segmented
      label={t('pickers.market')}
      value={value}
      onChange={onChange}
      size={size}
      options={MARKET_IDS.map((m) => ({ value: m, label: t(`markets.${m}`) }))}
    />
  )
}
