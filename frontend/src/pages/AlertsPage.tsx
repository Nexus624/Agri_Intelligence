import { useState } from 'react'
import { Bell, ListChecks } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { AlertCard } from '@/components/common/AlertCard'
import { DataGate } from '@/components/common/DataGate'
import { PageHeader } from '@/components/common/PageHeader'
import { QueryView } from '@/components/common/QueryView'
import { RulesList } from '@/components/common/RulesList'
import { Section } from '@/components/common/Section'
import { Segmented } from '@/components/ui/segmented'
import { CROP_IDS, type CropId } from '@/config/catalog'
import { useMode } from '@/context/ModeContext'
import { useApiQuery } from '@/hooks/useApiQuery'
import { api } from '@/lib/api'
import type { Severity } from '@/types/analytics'

function Content({ version }: { version: number }) {
  const { t } = useTranslation()
  const { isAdvanced } = useMode()
  const [crop, setCrop] = useState<CropId | 'all'>('all')
  const [severity, setSeverity] = useState<Severity | 'all'>('all')
  const q = useApiQuery(() => api.intelligence(), [version])
  return (
    <>
      <div className="glass flex flex-wrap items-center gap-3 rounded-2xl p-3">
        <Segmented
          label={t('pickers.crop')}
          value={crop}
          onChange={setCrop}
          size="sm"
          options={[{ value: 'all' as const, label: t('alerts.all') }, ...CROP_IDS.map((c) => ({ value: c, label: t(`crops.${c}`) }))]}
        />
        <Segmented
          label={t('alerts.filter')}
          value={severity}
          onChange={setSeverity}
          size="sm"
          options={[
            { value: 'all' as const, label: t('alerts.all') },
            { value: 'high' as const, label: t('alerts.severity.high') },
            { value: 'medium' as const, label: t('alerts.severity.medium') },
          ]}
        />
      </div>
      <QueryView q={q} slow>
        {(d) => {
          const list = d.alerts.filter((a) => (crop === 'all' || a.commodity === crop) && (severity === 'all' || a.severity === severity))
          return (
            <div className="grid gap-6 lg:grid-cols-3">
              <Section className="lg:col-span-2" icon={<Bell className="size-5" />} title={`${t('nav.items.alerts.label')} (${list.length})`}>
                {list.length ? (
                  <div className="flex flex-col gap-3">
                    {list.map((a) => (
                      <AlertCard key={a.id} alert={a} showRule={isAdvanced} />
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-base">{t('alerts.none')}</p>
                )}
              </Section>
              <Section icon={<ListChecks className="size-5" />} title={t('supplyDemand.rulesTitle')}>
                <RulesList rules={d.rules} />
              </Section>
            </div>
          )
        }}
      </QueryView>
    </>
  )
}

export function AlertsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader navKey="alerts" />
      <DataGate>{(_, v) => <Content version={v} />}</DataGate>
    </div>
  )
}
