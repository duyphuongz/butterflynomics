import { CircleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { GuideFamily } from '@/types/guide.types'
import { useGuideContent } from './content'
import { guideFamilies } from './tasks'

/** Chọn loại tin để xem. marked: loại có ô quá giới hạn, để không bị khuất sau nút chưa chọn. */
export function FamilyButtons({
  value,
  onChange,
  marked = [],
}: {
  value: GuideFamily
  onChange: (family: GuideFamily) => void
  marked?: GuideFamily[]
}) {
  const t = useGuideContent()
  return (
    <div role="group" aria-label={t.familyGroup} className="flex flex-wrap gap-1">
      {guideFamilies.map((family) => (
        <Button
          key={family}
          type="button"
          size="sm"
          variant={value === family ? 'secondary' : 'ghost'}
          aria-pressed={value === family}
          onClick={() => onChange(family)}
        >
          {marked.includes(family) && <CircleAlert aria-hidden className="dark:text-destructive" />}
          {t.familyNames[family]}
          {marked.includes(family) && <span className="sr-only">, {t.hasOver}</span>}
        </Button>
      ))}
    </div>
  )
}
