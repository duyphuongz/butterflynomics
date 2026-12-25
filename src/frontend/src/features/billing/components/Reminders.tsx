import { useRef, useState } from 'react'
import { Field } from '@/components/common/Field'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { ResourceState } from '@/hooks/useResource'
import type { BillingSettings } from '@/types/billing.types'
import type { AnalysisQuota } from '@/types/workspace.types'
import { useBillingContent } from '../content'
import { saveBillingSettings } from '../services/billingApi'
import { BlockState } from './BlockState'
import { SELF_LIMIT_ID } from './ids'

type Settings = ResourceState<BillingSettings> & { replace: (data: BillingSettings) => void }
type Notice = 'reminder' | 'limit' | 'cleared' | 'failed'

const NOTIFY = ['notifyNear', 'notifyOut', 'notifyBefore'] as const

function Form({
  saved,
  dayLimit,
  onSave,
}: {
  saved: BillingSettings
  /** Hạn mức ngày của gói; chưa có thì chưa sửa được giới hạn. */
  dayLimit: number | undefined
  onSave: (next: BillingSettings) => Promise<void>
}) {
  const t = useBillingContent()
  const [draft, setDraft] = useState(saved.selfLimit === null ? '' : String(saved.selfLimit))
  const [sending, setSending] = useState<BillingSettings>()
  const [notice, setNotice] = useState<Notice>()
  const inFlight = useRef(false)
  const queued = useRef<{ next: BillingSettings; done: Notice }>(undefined)
  // Bản đang gửi, nếu có, là bản người dùng đang thấy. Thay đổi mới chồng lên bản này.
  const shown = sending ?? saved
  const value = draft === '' ? null : Number(draft)
  const changed = value !== shown.selfLimit
  const bad =
    changed &&
    draft !== '' &&
    (!/^\d+$/.test(draft) || value! < 1 || (dayLimit !== undefined && value! > dayLimit))

  // Gửi lần lượt. Bấm tiếp khi đang lưu thì giữ bản mới nhất và gửi sau, không bỏ mất.
  async function save(next: BillingSettings, done: Notice) {
    queued.current = { next, done }
    setSending(next)
    setNotice(undefined)
    if (inFlight.current) return
    inFlight.current = true
    let job: { next: BillingSettings; done: Notice } | undefined = queued.current
    try {
      while (job) {
        queued.current = undefined
        await onSave(job.next)
        if (!queued.current) setNotice(job.done)
        job = queued.current
      }
    } catch {
      queued.current = undefined
      setNotice('failed')
    } finally {
      inFlight.current = false
      setSending(undefined)
    }
  }

  return (
    <>
      <div className="grid gap-1 p-2">
        {NOTIFY.map((key) => (
          <label
            key={key}
            className="flex items-center gap-2.5 rounded-md px-2 py-2 hover:bg-foreground/5"
          >
            <input
              type="checkbox"
              className="size-4 shrink-0 accent-(--primary)"
              checked={shown[key]}
              onChange={(event) => void save({ ...shown, [key]: event.target.checked }, 'reminder')}
            />
            {t[key]}
          </label>
        ))}
        <p className="px-2 text-xs text-ink-muted">{t.alwaysNotify}</p>
      </div>
      <form
        noValidate
        className="border-t p-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (bad || !changed || dayLimit === undefined) return
          setDraft(value === null ? '' : String(value))
          void save({ ...shown, selfLimit: value }, value === null ? 'cleared' : 'limit')
        }}
      >
        <Field
          id={SELF_LIMIT_ID}
          label={t.limitLabel}
          help={dayLimit === undefined ? undefined : t.limitHelp(dayLimit)}
          error={bad && dayLimit !== undefined ? t.limitError(dayLimit) : undefined}
        >
          {(control) => (
            <div className="flex items-center gap-2">
              <Input
                {...control}
                inputMode="numeric"
                autoComplete="off"
                className="w-20"
                value={draft}
                onChange={(event) => {
                  setNotice(undefined)
                  setDraft(event.target.value.trim())
                }}
              />
              <span className="text-ink-muted">{t.unit}</span>
              <Button
                type="submit"
                variant="outline"
                disabled={bad || !changed || dayLimit === undefined}
              >
                {t.save}
              </Button>
            </div>
          )}
        </Field>
      </form>
      <p role="status" className="px-4 pb-3 text-sm empty:hidden">
        {notice === 'reminder' && t.reminderSaved}
        {notice === 'limit' && t.limitSaved(saved.selfLimit ?? 0)}
        {notice === 'cleared' && t.limitCleared}
      </p>
      {notice === 'failed' && (
        <p role="alert" className="px-4 pb-3 text-sm dark:text-destructive">
          {t.saveFailed}
        </p>
      )}
    </>
  )
}

export function Reminders({
  settings,
  quota,
}: {
  settings: Settings
  quota: ResourceState<AnalysisQuota>
}) {
  const t = useBillingContent()
  return (
    <Panel title={t.reminders} note={t.remindersNote}>
      <BlockState of={[settings]} />
      {settings.data && quota.error !== undefined && <BlockState of={[quota]} />}
      {settings.data && (
        <Form
          saved={settings.data}
          dayLimit={quota.data?.limit}
          onSave={async (next) => {
            settings.replace(await saveBillingSettings(next))
            quota.reload()
          }}
        />
      )}
    </Panel>
  )
}
