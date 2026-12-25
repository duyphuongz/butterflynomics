import { TriangleAlert } from 'lucide-react'
import { AdminLink } from '@/features/admin/components/AdminLink'
import { useLanguage } from '@/hooks/useLanguage'
import { modelNames, pricesContent } from './content'

/** Dùng chung ở Chi phí API, Ngân sách, Giá và hóa đơn. `link`: hiện lối tới trang đặt giá. */
export function UnpricedWarning({ models, link = false }: { models: string[]; link?: boolean }) {
  const language = useLanguage()
  const t = pricesContent[language]
  if (!models.length) return null
  const names = models.map((model) => modelNames[language][model] ?? model).join(', ')
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-card px-4 py-3 text-sm ring-1 ring-foreground/10"
    >
      <p className="flex min-w-0 items-start gap-2">
        <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
        <span>
          <strong className="font-medium">
            {t.unpriced}: {names}.
          </strong>{' '}
          {t.unpricedNote}
        </span>
      </p>
      {link && <AdminLink page="adminPrices">{t.setPrice}</AdminLink>}
    </div>
  )
}
