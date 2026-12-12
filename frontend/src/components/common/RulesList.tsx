import { Link } from 'react-router-dom'
import { Settings2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { findNavItem } from '@/config/navigation'
import type { DetectionRules } from '@/types/analytics'

/** The exact rules the server applied, so every alert is explainable. */
export function RulesList({ rules }: { rules: DetectionRules }) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm sm:text-base">
        <li>{t('supplyDemand.rules.surplus', { medium: rules.surplus_ratio, high: rules.high_surplus_ratio })}</li>
        <li>{t('supplyDemand.rules.shortage', { medium: rules.shortage_ratio, high: rules.severe_shortage_ratio })}</li>
        <li>{t('supplyDemand.rules.crash', { pct: rules.crash_drop_pct })}</li>
        <li>{t('supplyDemand.rules.wastage', { share: Math.round(rules.wastage_storage_share * 100) })}</li>
        <li>{t('supplyDemand.rules.window', { days: rules.recent_window_days })}</li>
      </ul>
      <Button asChild variant="outline" size="sm" className="self-start">
        <Link to={findNavItem('settings').path}>
          <Settings2 /> {t('supplyDemand.editRules')}
        </Link>
      </Button>
    </div>
  )
}
