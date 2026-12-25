import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { useSiteContent } from '@/config/siteContent'
import { Changes, type Change } from './Changes'
import { None } from './Feedback'
import { Panel } from './Panel'

type Entry = {
  id: string | number
  title: string
  at: ReactNode
  changes?: Change[]
  before?: unknown
}

export function History<T extends Entry>({
  version,
  list,
  onRestore,
}: {
  version: number
  list: T[]
  onRestore?: (entry: T) => void
}) {
  const { edit } = useSiteContent()
  return (
    <Panel title={edit.history} note={edit.version(version)}>
      {list.length === 0 ? (
        <None>{edit.empty}</None>
      ) : (
        <ol className="divide-y">
          {list.map((entry) => (
            <li key={entry.id} className="flex flex-col gap-1 px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p>
                  <span className="font-medium">{entry.title}</span>
                  <span className="block text-xs text-ink-muted">{entry.at}</span>
                </p>
                {onRestore && entry.before != null && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={edit.restoreBefore(entry.title)}
                    onClick={() => onRestore(entry)}
                  >
                    {edit.restore}
                  </Button>
                )}
              </div>
              {entry.changes && <Changes list={entry.changes} />}
            </li>
          ))}
        </ol>
      )}
    </Panel>
  )
}
