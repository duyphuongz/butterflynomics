import { Plus, X } from 'lucide-react'
import { None } from '@/components/common/Feedback'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import type { GuideExample } from '@/types/guide.types'
import { useGuideContent } from './content'
import { fieldId } from './draft'
import { GuideField } from './GuideField'
import { MAX_EXAMPLES } from './tasks'

const ADD = 'guide-add-example'
const removeId = (index: number) => 'guide-remove-example-' + index
// Đợi React vẽ xong rồi mới chuyển focus.
const focusLater = (id: string) =>
  window.requestAnimationFrame(() => document.getElementById(id)?.focus())

export type ExampleRow = GuideExample & { id: number }

export function Examples({
  rows,
  onChange,
}: {
  rows: ExampleRow[]
  onChange: (rows: ExampleRow[]) => void
}) {
  const t = useGuideContent()
  function add() {
    const id = Math.max(-1, ...rows.map((row) => row.id)) + 1
    onChange([...rows, { id, good: '', bad: '' }])
    focusLater(fieldId('example.' + rows.length + '.good'))
  }
  function remove(index: number) {
    const next = rows.filter((_, i) => i !== index)
    onChange(next)
    focusLater(next.length ? removeId(Math.min(index, next.length - 1)) : ADD)
  }
  const edit = (index: number, part: Partial<GuideExample>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...part } : row)))
  return (
    <Panel
      title={t.examples}
      note={t.examplesNote}
      action={
        rows.length < MAX_EXAMPLES && (
          <Button id={ADD} type="button" size="sm" variant="outline" onClick={add}>
            <Plus aria-hidden />
            {t.addExample}
          </Button>
        )
      }
    >
      {rows.length === 0 ? (
        <None>{t.noExamples}</None>
      ) : (
        <ol className="divide-y">
          {rows.map((row, i) => (
            <li key={row.id} aria-label={t.example(i + 1)} className="p-4">
              <div className="grid gap-3 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                <GuideField
                  short
                  field={'example.' + i + '.good'}
                  label={t.good}
                  value={row.good}
                  onChange={(good) => edit(i, { good })}
                />
                <GuideField
                  short
                  field={'example.' + i + '.bad'}
                  label={t.bad}
                  value={row.bad}
                  onChange={(bad) => edit(i, { bad })}
                />
                <Button
                  id={removeId(i)}
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="justify-self-end @2xl:mt-6"
                  aria-label={t.removeExample(i + 1)}
                  onClick={() => remove(i)}
                >
                  <X aria-hidden />
                </Button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  )
}
