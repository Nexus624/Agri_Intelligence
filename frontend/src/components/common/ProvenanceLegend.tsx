import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PROVENANCE_KINDS } from '@/lib/provenance'
import { DataProvenanceBadge } from './DataProvenanceBadge'

/** Explains the data-integrity labels used on every chart and table. */
export function ProvenanceLegend() {
  const { t } = useTranslation()
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('provenance.legendTitle')}</CardTitle>
        <CardDescription>{t('provenance.legendDescription')}</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid grid-cols-[auto_1fr] items-start gap-x-4 gap-y-3">
          {PROVENANCE_KINDS.map((k) => (
            <li key={k} className="col-span-2 grid grid-cols-subgrid text-sm">
              <span>
                <DataProvenanceBadge kind={k} />
              </span>
              <span className="text-muted-foreground">{t(`provenance.${k}.help`)}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
