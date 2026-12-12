import { BookOpen, Droplets, IndianRupee, Languages, TrendingUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/common/PageHeader'
import { Section } from '@/components/common/Section'
import { Card, CardContent } from '@/components/ui/card'

const TOPICS = [
  { id: 'modal', icon: IndianRupee },
  { id: 'range', icon: IndianRupee },
  { id: 'arrival', icon: Droplets },
  { id: 'volatility', icon: TrendingUp },
  { id: 'excess', icon: TrendingUp },
  { id: 'insufficient', icon: TrendingUp },
  { id: 'netProfit', icon: IndianRupee },
  { id: 'differentPrices', icon: TrendingUp },
] as const

/** Farmer-friendly explanations of the technical terms used across the app. */
export function HelpPage() {
  const { t } = useTranslation()
  const languageItems = t('help.languageNote', { returnObjects: true }) as string[]
  return (
    <div className="flex flex-col gap-6">
      <PageHeader navKey="help" />
      <Section icon={<BookOpen className="size-5" />} title={t('help.glossaryTitle')} subtitle={t('help.glossaryIntro')}>
        <div className="grid gap-4 sm:grid-cols-2">
          {TOPICS.map(({ id, icon: Icon }) => (
            <Card key={id} className="bg-white/80">
              <CardContent className="flex gap-3">
                <Icon className="text-primary mt-1 size-5 shrink-0" aria-hidden />
                <div>
                  <h3 className="font-semibold">{t(`help.topics.${id}.term`)}</h3>
                  <p className="text-muted-foreground mt-1 text-sm leading-relaxed">{t(`help.topics.${id}.text`)}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </Section>

      <Section icon={<Languages className="size-5" />} title={t('help.languageTitle')} subtitle={t('help.languageSubtitle')}>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-sm">
          {languageItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Section>

      <Section icon={<Droplets className="size-5" />} title={t('help.dataTitle')} subtitle={t('help.dataSubtitle')}>
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">{t('help.dataSources')}</dt>
            <dd className="mt-1 font-medium">{t('help.dataSourcesValue')}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t('help.dataFreshness')}</dt>
            <dd className="mt-1 font-medium">{t('help.dataFreshnessValue')}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t('help.dataUnits')}</dt>
            <dd className="mt-1 font-medium">{t('help.dataUnitsValue')}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t('help.dataLimits')}</dt>
            <dd className="mt-1 font-medium">{t('help.dataLimitsValue')}</dd>
          </div>
        </dl>
      </Section>
    </div>
  )
}
