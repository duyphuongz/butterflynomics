import { CircleAlert } from 'lucide-react'
import { Panel } from '@/components/common/Panel'
import type { GuideTask } from '@/types/guide.types'
import { useGuideContent } from './content'
import type { FieldKey } from './draft'
import { fieldLabel } from './format'
import type { GuideWarning } from './warnings'

export function WarningList({
  task,
  list,
  onGoTo,
}: {
  task: GuideTask
  list: GuideWarning[]
  onGoTo: (field: FieldKey) => void
}) {
  const t = useGuideContent()
  return (
    <>
      {/* Vùng thông báo luôn có sẵn để trình đọc màn hình đọc khi số chỗ thay đổi. */}
      <p role="status" className="sr-only">
        {list.length > 0 && t.warningCount(list.length)}
      </p>
      {list.length > 0 && (
        <Panel title={t.warnings} note={t.warningsNote}>
          <ul className="space-y-1 p-2">
            {list.map((warning) => (
              <li key={warning.field + warning.kind}>
                <button
                  type="button"
                  className="flex w-full cursor-pointer gap-2 rounded-md p-2 text-start hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                  onClick={() => onGoTo(warning.field)}
                >
                  <CircleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0 dark:text-caution" />
                  <span>
                    <span className="font-medium text-(--link) underline underline-offset-4 dark:text-chart-3">
                      {fieldLabel(t, task, warning.field)}
                    </span>{' '}
                    {t.warningPhrase(warning.phrase)} {t.warningKinds[warning.kind]}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  )
}
