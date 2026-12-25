import { useState } from 'react'
import { Bad } from '@/components/common/Feedback'
import { LeaveDialog } from '@/components/common/LeaveDialog'
import { Modal } from '@/components/common/Modal'
import { Review } from '@/components/common/Review'
import { SaveBar } from '@/components/common/SaveBar'
import { Button } from '@/components/ui/button'
import { useSiteContent } from '@/config/siteContent'
import { getProvider, saveConfig } from '@/features/admin/services/adminApi'
import { useLanguage } from '@/hooks/useLanguage'
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges'
import { ApiError } from '@/services/api/errors'
import type { ProviderConfig, ProviderDetail } from '@/types/provider.types'
import { configValues } from '@/utils/providerConfig'
import { useProviderCopy } from './content'
import { draftFor, effects, restoreEdits, type Edits } from './draft'
import { changeText } from './fields'
import { ProviderPanels } from './ProviderPanels'

type Props = {
  onKey: () => void
  provider: ProviderDetail
  replace: (p: ProviderDetail) => void
  notify: (text?: string) => void
}

export function ProviderEditor({ provider, replace, notify, onKey }: Props) {
  const t = useProviderCopy()
  const { edit } = useSiteContent()
  const lang = useLanguage()
  const [edits, setEdits] = useState<Edits>({})
  const [serverErrors, setServerErrors] = useState<Edits>({})
  const [restore, setRestore] = useState<ProviderConfig>()
  const [review, setReview] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<'conflict' | 'failure' | 'loadFailed'>()
  const draft = draftFor(provider, edits, t)
  const errors = { ...serverErrors, ...draft.errors }
  const count = draft.changes.length
  const blocker = useUnsavedChanges(count > 0)
  const conflict = error === 'conflict' || error === 'loadFailed'

  function reset() {
    setEdits({})
    setServerErrors({})
    setError(undefined)
    notify()
  }
  function onEdit(field: string, value: string) {
    const next = { ...edits, [field]: value }
    const issues = { ...serverErrors }
    delete issues[field]
    if (field.endsWith('.model')) {
      const backup = field.replace('.model', '.backupModel')
      if (draft.values[backup] === value) next[backup] = ''
      delete issues[backup]
    }
    const original = configValues(provider.config)
    for (const key of Object.keys(next))
      if (next[key] === String(original[key] ?? '')) delete next[key]
    setEdits(next)
    setServerErrors(issues)
    notify()
  }
  function fill(config: ProviderConfig) {
    reset()
    const values = restoreEdits(provider.config, config)
    setEdits(values)
    setRestore(undefined)
    notify(Object.keys(values).length ? t.restored : t.unchanged)
    document.querySelector('h1')?.focus()
  }
  async function submit() {
    if (busy || (!conflict && (count === 0 || Object.keys(errors).length))) return
    setBusy(true)
    try {
      if (conflict) {
        const latest = await getProvider(provider.id)
        replace(latest)
        const updated = draftFor(latest, edits, t)
        setEdits(Object.fromEntries(updated.changes.map((c) => [c.field, updated.values[c.field]])))
        setError(undefined)
        if (!updated.changes.length || Object.keys(updated.errors).length) {
          setReview(false)
          if (!updated.changes.length) notify(t.unchanged)
        }
        return
      }
      const saved = await saveConfig(provider.id, provider.version, draft.config)
      replace(saved)
      reset()
      setReview(false)
      notify(t.saved(saved.version))
      document.querySelector('h1')?.focus()
    } catch (e) {
      if (conflict) setError('loadFailed')
      else if (e instanceof ApiError && e.status === 409 && e.code === 'CONFIG_CHANGED')
        setError('conflict')
      else if (e instanceof ApiError && e.status === 422) {
        const issues: Edits = {}
        for (const issue of e.details) {
          const field = issue.field.replace(/^config\./, '')
          const path = Object.keys(draft.values).find((k) => k === field || k === 'limits.' + field)
          if (path) issues[path] = t.invalid
        }
        const first = Object.keys(issues)[0]
        if (!first) {
          setError('failure')
          return
        }
        setServerErrors(issues)
        setReview(false)
        window.requestAnimationFrame(() => document.getElementById(first)?.focus())
      } else setError('failure')
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <ProviderPanels
        onKey={onKey}
        provider={provider}
        values={draft.values}
        errors={errors}
        onEdit={onEdit}
        onRestore={(before) => (count ? setRestore(before) : fill(before))}
      />
      <SaveBar
        count={count}
        errors={Object.keys(errors).length}
        onReset={reset}
        onReview={() => {
          setError(undefined)
          setReview(true)
        }}
      />
      {review && (
        <Review
          list={draft.changes.map((c) => changeText(c, t, lang))}
          about={t.about}
          notes={effects(provider, draft.config, t)}
          onSave={submit}
          onClose={() => setReview(false)}
          saving={busy}
          disabled={conflict || !!Object.keys(errors).length}
        >
          {error && (
            <div role="alert" className="grid justify-items-start gap-2">
              <Bad>{t[error]}</Bad>
              {conflict && (
                <Button disabled={busy} variant="outline" onClick={submit}>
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
            <Button variant="outline" onClick={() => setRestore(undefined)}>
              {edit.back}
            </Button>
            <Button variant="destructive" onClick={() => fill(restore)}>
              {edit.restore}
            </Button>
          </div>
        </Modal>
      )}
      <LeaveDialog blocker={blocker} />
    </>
  )
}
