import { useRef, useState } from 'react'
import { CircleCheck, LoaderCircle } from 'lucide-react'
import { Bad } from '@/components/common/Feedback'
import { Field } from '@/components/common/Field'
import { Modal } from '@/components/common/Modal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { pauseProvider, replaceKey, testConnection } from '@/features/admin/services/adminApi'
import { useLanguage } from '@/hooks/useLanguage'
import { errorCode } from '@/services/api/errors'
import type { ProviderDetail, ProviderId } from '@/types/provider.types'
import { localTime } from '@/utils/workspaceTime'
import { useProviderCopy } from './content'
import { stamp } from './fields'

type Props = {
  id: ProviderId
  onClose: () => void
  onDone: (p: ProviderDetail, message: string) => void
}

export function KeyDialog({ id, onClose, onDone }: Props) {
  const t = useProviderCopy()
  const [key, setKey] = useState('')
  const [password, setPassword] = useState('')
  const [latency, setLatency] = useState<number>()
  const [busy, setBusy] = useState(false)
  const [issue, setIssue] = useState<'wrong' | 'keyBad' | 'failed' | 'failure'>()
  const passwordInput = useRef<HTMLInputElement>(null)
  const tested = latency !== undefined
  const disabled = busy || (tested ? !password : key.trim().length < 16)
  async function submit() {
    if (disabled) return
    setBusy(true)
    setIssue(undefined)
    try {
      if (tested) {
        const updated = await replaceKey(id, key.trim(), password)
        onDone(updated, t.keySaved)
      } else {
        const result = await testConnection(id, key.trim())
        if (result.ok && result.latencyMs !== null) {
          setLatency(result.latencyMs)
          requestAnimationFrame(() => passwordInput.current?.focus())
        } else setIssue(result.code === 'KEY_REJECTED' ? 'keyBad' : 'failed')
      }
    } catch (error) {
      const code = errorCode(error)
      if (code === 'WRONG_PASSWORD') {
        setIssue('wrong')
        setPassword('')
        requestAnimationFrame(() => passwordInput.current?.focus())
      } else if (code === 'KEY_REJECTED') {
        setIssue('keyBad')
        setLatency(undefined)
        setPassword('')
      } else setIssue(tested ? 'failure' : 'failed')
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal
      title={t.replaceKey + ' ' + t.names[id]}
      about={t.keyAbout}
      onClose={onClose}
      busy={busy}
    >
      <form
        autoComplete="off"
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <Field label={t.newKey} help={t.keyHelp} error={issue === 'keyBad' ? t.keyBad : undefined}>
          {(props) => (
            <Input
              {...props}
              type="password"
              readOnly={busy}
              autoComplete="off"
              spellCheck={false}
              value={key}
              onChange={(e) => {
                setKey(e.target.value)
                setLatency(undefined)
                setPassword('')
                setIssue(undefined)
              }}
            />
          )}
        </Field>
        {tested && (
          <>
            <p role="status" className="flex items-center gap-1.5">
              <CircleCheck aria-hidden className="size-4 text-primary dark:text-positive" />
              {t.keyOk(latency)}
            </p>
            <Field
              label={t.password}
              help={t.passwordHelp}
              error={issue === 'wrong' ? t.wrong : undefined}
            >
              {(props) => (
                <Input
                  {...props}
                  ref={passwordInput}
                  type="password"
                  readOnly={busy}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    setIssue(undefined)
                  }}
                />
              )}
            </Field>
          </>
        )}
        {(issue === 'failure' || issue === 'failed') && (
          <p role="alert">
            <Bad>{t[issue]}</Bad>
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
            {t.cancel}
          </Button>
          <Button type="submit" disabled={disabled}>
            {busy && <LoaderCircle aria-hidden className="motion-safe:animate-spin" />}
            {tested ? t.replaceKey : t.tryKey}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export function pauseEnd(duration: string, now: number) {
  if (duration === 'manual') return null
  const date = new Date(now)
  if (duration === 'day') date.setUTCHours(24, 0, 0, 0)
  else date.setTime(now + 3600000)
  return date.toISOString()
}

export function PauseDialog({ id, onClose, onDone }: Props) {
  const t = useProviderCopy()
  const lang = useLanguage()
  const [duration, setDuration] = useState('hour')
  const [now] = useState(Date.now)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  async function pause() {
    if (busy) return
    setBusy(true)
    setFailed(false)
    try {
      const updated = await pauseProvider(id, pauseEnd(duration, Date.now()))
      onDone(
        updated,
        t.paused(updated.pausedUntil ? t.until(stamp(updated.pausedUntil, lang)) : t.indefinite),
      )
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }
  const name = t.names[id]
  return (
    <Modal
      title={t.pause + ' ' + name + '?'}
      about={t.pauseAbout(name)}
      busy={busy}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" disabled={busy} onClick={onClose}>
            {t.cancel}
          </Button>
          <Button variant="destructive" disabled={busy} onClick={pause}>
            {t.pause}
          </Button>
        </>
      }
    >
      <div>
        <h3 className="font-medium">{t.during}</h3>
        <ul className="mt-1.5 list-disc space-y-1 pl-5">
          {t.stops[id].map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </div>
      <Field label={t.duration}>
        {(props) => (
          <Select disabled={busy} value={duration} onValueChange={setDuration}>
            <SelectTrigger {...props} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="hour">{t.hour(localTime(pauseEnd('hour', now)!))}</SelectItem>
              <SelectItem value="day">{t.endDay(stamp(pauseEnd('day', now)!, lang))}</SelectItem>
              <SelectItem value="manual">{t.manual}</SelectItem>
            </SelectContent>
          </Select>
        )}
      </Field>
      {failed && (
        <p role="alert">
          <Bad>{t.failure}</Bad>
        </p>
      )}
    </Modal>
  )
}
