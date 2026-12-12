import { useTranslation } from 'react-i18next'
import { BrandLogoMark } from '@/components/common/Illustrations'

/** Logo mark + wordmark for dark surfaces (sidebar, mobile top bar). */
export function BrandMark({ showTagline = true }: { showTagline?: boolean }) {
  const { t } = useTranslation()
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex size-10 items-center justify-center rounded-xl bg-white/95 p-1 shadow-sm">
        <BrandLogoMark className="size-full" />
      </span>
      <div className="leading-tight">
        <div className="text-[15px] font-extrabold tracking-wide text-white">
          AGRI <span className="text-sidebar-primary">INTELLIGENCE</span>
        </div>
        {showTagline && <div className="text-sidebar-muted text-[10px] font-semibold tracking-[0.14em]">{t("app.tagline")}</div>}
      </div>
    </div>
  )
}
