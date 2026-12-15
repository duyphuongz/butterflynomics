import { useId, useRef, useState, type FormEvent, type Ref } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  changePassword as changePasswordApi,
  missingPasswordRuleKeys,
  formatMissingRules,
  type PasswordRule,
} from '@/features/auth'
import {
  mapChangePasswordError,
  type ChangePasswordField,
} from '@/features/workspace/changePasswordErrors'
import { workspaceContent, type changePassword } from '@/features/workspace/content'
import { useLanguage } from '@/hooks/useLanguage'
import { errorCode } from '@/services/api/errors'

type ErrorKey = Exclude<keyof typeof changePassword.errors, 'newWeak'>
type Errors = Partial<Record<ChangePasswordField, ErrorKey | PasswordRule[]>>
type Result =
  { kind: 'success' } | { kind: 'fail'; code: string } | { kind: 'invalid'; errors: Errors } | null

const FIELDS: ChangePasswordField[] = ['oldPassword', 'newPassword', 'confirm']

/** Một ô mật khẩu kiểu template: nhãn, ô nhập, gợi ý, lỗi (gắn với ô qua aria-describedby). */
function PasswordField({
  label,
  hint,
  error,
  inputRef,
  ...input
}: {
  label: string
  hint?: string
  error?: string
  inputRef: Ref<HTMLInputElement>
  name: string
  autoComplete: string
  value: string
  onChange: (e: { target: { value: string } }) => void
}) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <Input
        {...input}
        id={id}
        ref={inputRef}
        type="password"
        required
        maxLength={72}
        aria-invalid={error ? true : undefined}
        aria-describedby={[errorId, hintId].filter(Boolean).join(' ') || undefined}
      />
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  )
}

export function ChangePasswordForm() {
  const language = useLanguage()
  const { changePassword } = workspaceContent[language]
  const [values, setValues] = useState({ oldPassword: '', newPassword: '', confirm: '' })
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Result>(null)
  const oldRef = useRef<HTMLInputElement>(null)
  const newRef = useRef<HTMLInputElement>(null)
  const confirmRef = useRef<HTMLInputElement>(null)

  /** Chỉ gọi trong event handler: không đọc ref.current lúc render (lint react-hooks/refs). */
  const focusField = (field: ChangePasswordField) =>
    ({ oldPassword: oldRef, newPassword: newRef, confirm: confirmRef })[field].current?.focus()
  const { errors: text } = changePassword
  // Lưu mã thay vì câu đã dịch để đổi ngôn ngữ mà vẫn giữ nội dung và lỗi đang hiện.
  const serverError =
    result?.kind === 'fail' ? mapChangePasswordError(result.code, text) : undefined

  function messageFor(field: ChangePasswordField) {
    if (serverError?.field === field) return serverError.message
    const error = result?.kind === 'invalid' ? result.errors[field] : undefined
    if (!error) return undefined
    if (!Array.isArray(error)) return text[error]
    return `${text.newWeak}${formatMissingRules(error, language)}.`
  }

  const setValue = (field: ChangePasswordField) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [field]: e.target.value }))

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const { oldPassword, newPassword, confirm } = values
    const next: Errors = {}
    if (!oldPassword) next.oldPassword = 'oldEmpty'
    // Backend chưa kiểm tra độ mạnh mật khẩu: frontend chặn giống form đăng ký.
    const missing = missingPasswordRuleKeys(newPassword)
    if (!newPassword) next.newPassword = 'newEmpty'
    else if (missing.length) next.newPassword = missing
    if (!confirm) next.confirm = 'confirmEmpty'
    else if (newPassword && confirm !== newPassword) next.confirm = 'confirmMismatch'
    const firstInvalid = FIELDS.find((f) => next[f])
    if (firstInvalid) {
      setResult({ kind: 'invalid', errors: next })
      return focusField(firstInvalid)
    }
    setResult(null)

    setBusy(true)
    try {
      await changePasswordApi(oldPassword, newPassword, confirm)
      setValues({ oldPassword: '', newPassword: '', confirm: '' })
      setResult({ kind: 'success' })
    } catch (error) {
      const code = errorCode(error)
      const { field } = mapChangePasswordError(code, text)
      setResult({ kind: 'fail', code })
      if (field) focusField(field)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      aria-label={changePassword.formLabel}
      noValidate
      onSubmit={onSubmit}
      className="grid max-w-sm gap-4"
    >
      <PasswordField
        label={changePassword.oldPassword}
        name="oldPassword"
        autoComplete="current-password"
        value={values.oldPassword}
        onChange={setValue('oldPassword')}
        error={messageFor('oldPassword')}
        inputRef={oldRef}
      />
      <PasswordField
        label={changePassword.newPassword}
        name="newPassword"
        autoComplete="new-password"
        value={values.newPassword}
        onChange={setValue('newPassword')}
        hint={changePassword.newPasswordHint}
        error={messageFor('newPassword')}
        inputRef={newRef}
      />
      <PasswordField
        label={changePassword.confirm}
        name="confirm"
        autoComplete="new-password"
        value={values.confirm}
        onChange={setValue('confirm')}
        error={messageFor('confirm')}
        inputRef={confirmRef}
      />
      <Button type="submit" className="w-fit" aria-busy={busy || undefined} disabled={busy}>
        {changePassword.submit}
      </Button>
      {(result?.kind === 'success' || (serverError && !serverError.field)) && (
        <div role="status" className="rounded-lg border px-4 py-3 text-sm">
          <p
            className={`workspace-status font-medium ${serverError ? 'dark:text-destructive' : 'dark:text-positive'}`}
          >
            {serverError ? changePassword.failTitle : changePassword.successTitle}
          </p>
          <p className="text-muted-foreground">
            {serverError?.message ?? changePassword.successBody}
          </p>
        </div>
      )}
    </form>
  )
}
