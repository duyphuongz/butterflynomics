import { useState } from 'react'
import { Bad, None } from '@/components/common/Feedback'
import { History } from '@/components/common/History'
import { LeaveDialog } from '@/components/common/LeaveDialog'
import { Modal } from '@/components/common/Modal'
import { Panel } from '@/components/common/Panel'
import { Review } from '@/components/common/Review'
import { SaveBar } from '@/components/common/SaveBar'
import { Button } from '@/components/ui/button'
import { useSiteContent } from '@/config/siteContent'
import { getBudget, saveBudgetConfig } from '@/features/admin/services/adminApi'
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges'
import { ApiError } from '@/services/api/errors'
import type { BudgetConfig } from '@/types/admin.types'
import type { BudgetState } from '@/types/budget.types'
import { BudgetPreview } from './BudgetPreview'
import { RungsPanel, SpendingPanel } from './BudgetFields'
import { bounds, type NumberField } from './config'
import { useBudgetCopy } from './content'
import { baseValues, draftFor, editDraft, restoreEdits, type Edits, type FieldError } from './draft'
import { changeText, effects, historyEntry, type Usage } from './present'

export function BudgetEditor({
  budget,
  usage,
  month,
  replace,
  notify,
}: {
  budget: BudgetState
  usage: Usage
  month: number
  replace: (budget: BudgetState) => void
  notify: (text?: string) => void
}) {
  const { t, costs, language } = useBudgetCopy()
  const { edit } = useSiteContent()
  const [edits, setEdits] = useState<Edits>({})
  const [serverErrors, setServerErrors] = useState<Record<string, FieldError>>({})
  const [restore, setRestore] = useState<BudgetConfig>()
  const [review, setReview] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<'conflict' | 'failure' | 'loadFailed'>()
  const draft = draftFor(budget.config, edits)
  const errors = { ...serverErrors, ...draft.errors }
  const invalid = Object.keys(errors).length
  const count = draft.changes.length
  const blocker = useUnsavedChanges(count > 0)
  const conflict = error === 'conflict' || error === 'loadFailed'
  const names = costs

  function reset() {
    setEdits({})
    setServerErrors({})
    setError(undefined)
    notify()
  }
  function onEdit(field: string, value: string) {
    setEdits(editDraft(budget.config, edits, field, value))
    const issues = { ...serverErrors }
    delete issues[field]
    setServerErrors(issues)
    notify()
  }
  const focusTitle = () => document.querySelector('h1')?.focus()
  function fill(before: BudgetConfig) {
    reset()
    const values = restoreEdits(budget.config, before)
    setEdits(values)
    setRestore(undefined)
    notify(Object.keys(values).length ? t.restored : t.unchanged)
    focusTitle()
  }

  /** Lấy bản mới sau 409, giữ lại những ô đang sửa còn khác bản đó. */
  async function loadLatest() {
    const latest = await getBudget()
    replace(latest)
    const base = baseValues(latest.config)
    const kept = Object.fromEntries(
      Object.entries(edits).filter(([field, value]) => base[field] !== value),
    )
    const next = draftFor(latest.config, kept)
    setEdits(kept)
    setError(undefined)
    if (!next.changes.length) {
      setReview(false)
      notify(t.unchanged)
    } else if (!next.config) setReview(false)
  }

  async function submit() {
    if (busy || (!conflict && (!count || invalid))) return
    setBusy(true)
    try {
      if (conflict) return await loadLatest()
      const saved = await saveBudgetConfig(budget.version, draft.config!)
      replace(saved)
      reset()
      setReview(false)
      notify(t.saved(saved.version))
      focusTitle()
    } catch (e) {
      if (conflict) setError('loadFailed')
      else if (e instanceof ApiError && e.status === 409 && e.code === 'CONFIG_CHANGED')
        setError('conflict')
      else if (e instanceof ApiError && e.status === 422) {
        const issues: Record<string, FieldError> = {}
        for (const issue of e.details) {
          const field = issue.field.replace(/^config\./, '')
          if (!(field in draft.values)) continue
          const name = field.endsWith('.percent') ? 'percent' : (field as NumberField)
          issues[field] = { kind: 'range', ...bounds[name] }
        }
        const first = Object.keys(issues)[0]
        if (!first) return setError('failure')
        setServerErrors(issues)
        setReview(false)
        window.requestAnimationFrame(() => document.getElementById(first)?.focus())
      } else setError('failure')
    } finally {
      setBusy(false)
    }
  }

  const history = budget.history.map((h) => historyEntry(h, t, names, language))
  const fields = { values: draft.values, errors, onEdit, usage, month }

  return (
    <>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-4">
          <SpendingPanel {...fields} />
          <RungsPanel {...fields} />
        </div>
        <div className="grid min-w-0 gap-4">
          <BudgetPreview
            config={invalid ? null : draft.config}
            invalid={invalid > 0}
            usage={usage}
          />
          {budget.version === 0 && !history.length ? (
            <Panel title={edit.history}>
              <None>{edit.empty}</None>
            </Panel>
          ) : (
            <History
              version={budget.version}
              list={history}
              onRestore={(h) => {
                if (!h.before) return
                if (count) setRestore(h.before)
                else fill(h.before)
              }}
            />
          )}
        </div>
      </div>
      <SaveBar
        count={count}
        errors={invalid}
        onReset={reset}
        onReview={() => {
          setError(undefined)
          setReview(true)
        }}
      />
      {review && (
        <Review
          list={draft.changes.map((c) => changeText(c, t, names, month))}
          about={t.about}
          notes={
            draft.config
              ? effects(budget.config, draft.config, usage, budget.autoPaused, t, names, language)
              : []
          }
          onSave={submit}
          onClose={() => setReview(false)}
          saving={busy}
          disabled={conflict || invalid > 0}
        >
          {error && (
            <div role="alert" className="grid justify-items-start gap-2">
              <Bad>{t[error]}</Bad>
              {conflict && (
                <Button type="button" variant="outline" disabled={busy} onClick={submit}>
                  {t.loadNew}
                </Button>
              )}
            </div>
          )}
        </Review>
      )}
      {restore && (
        <Modal title={t.restoreQuestion} about={t.overwrite} onClose={() => setRestore(undefined)}>
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRestore(undefined)}>
              {edit.back}
            </Button>
            <Button type="button" variant="destructive" onClick={() => fill(restore)}>
              {edit.restore}
            </Button>
          </div>
        </Modal>
      )}
      <LeaveDialog blocker={blocker} />
    </>
  )
}
