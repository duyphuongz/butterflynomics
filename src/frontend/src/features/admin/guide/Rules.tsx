import { LockKeyhole } from 'lucide-react'
import { Panel } from '@/components/common/Panel'
import { useGuideContent } from './content'

/** Sáu luật cố định lấy từ API, chỉ đọc. Giữ nguyên tiếng Việt như khi gửi cho AI. */
export function Rules({ rules }: { rules: string[] }) {
  const t = useGuideContent()
  return (
    <Panel title={t.rulesTitle} note={[t.rulesNote, t.rulesLanguage].filter(Boolean).join(' ')}>
      <ul className="space-y-2 p-4">
        {rules.map((rule) => (
          <li key={rule} className="flex gap-2">
            <LockKeyhole aria-hidden className="mt-0.5 size-3.5 shrink-0 text-ink-muted" />
            <span>
              <span className="sr-only">{t.locked}: </span>
              <span lang="vi">{rule}</span>
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
