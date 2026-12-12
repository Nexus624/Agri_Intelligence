import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { Provenance } from '@/lib/provenance'

/** Every piece of displayed data must carry one of these labels (data-integrity rule). */
export function DataProvenanceBadge({ kind }: { kind: Provenance }) {
  const { t } = useTranslation()
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge variant={kind} tabIndex={0}>
          {t(`provenance.${kind}.label`)}
        </Badge>
      </TooltipTrigger>
      <TooltipContent>{t(`provenance.${kind}.help`)}</TooltipContent>
    </Tooltip>
  )
}
