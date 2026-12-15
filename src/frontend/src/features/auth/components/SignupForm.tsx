import { useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { AuthFailure } from '@/features/auth/components/AuthFailure'
import { AuthField } from '@/features/auth/components/AuthField'
import { getAuthContent, type signup } from '@/features/auth/content'
import { PasswordStrength } from '@/features/auth/components/PasswordStrength'
import { signUp } from '@/features/auth/session/sessionStore'
import {
  emailIssue,
  formatMissingRules,
  missingPasswordRuleKeys,
  type PasswordRule,
} from '@/features/auth/validation'
import { useLanguage } from '@/hooks/useLanguage'
import { errorCode } from '@/services/api/errors'

type Field = 'email' | 'password' | 'confirm'
type ErrorKey = Exclude<keyof typeof signup.errors, 'passwordWeak'>
type Errors = Partial<Record<Field, ErrorKey | PasswordRule[]>>

/** Lỗi backend gắn được vào một ô thì hiện dưới ô đó; còn lại hiện thông báo chung. */
const FIELD_ERRORS: Record<string, { field: Field; message: ErrorKey }> = {
  EMAIL_ALREADY_USED: { field: 'email', message: 'emailTaken' },
  INVALID_EMAIL: { field: 'email', message: 'emailInvalid' },
  INVALID_PASSWORD: { field: 'password', message: 'passwordRejected' },
  PASSWORD_CONFIRMATION_MISMATCH: { field: 'confirm', message: 'confirmMismatch' },
}

/** Đăng ký thành công thì GuestOnly chuyển sang workspace, form không tự chuyển trang. */
export function SignupForm() {
  const language = useLanguage()
  const { signup } = getAuthContent(language)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<'network' | 'unknown' | null>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const confirmRef = useRef<HTMLInputElement>(null)

  function messageFor(field: Field) {
    const error = errors[field]
    if (!error) return undefined
    if (!Array.isArray(error)) return signup.errors[error]
    return `${signup.errors.passwordWeak}${formatMissingRules(error, language)}.`
  }

  /** Chỉ gọi trong event handler: không đọc ref.current lúc render (lint react-hooks/refs). */
  const focusField = (field: Field) =>
    ({ email: emailRef, password: passwordRef, confirm: confirmRef })[field].current?.focus()

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const value = email.trim()
    const next: Errors = { email: emailIssue(value) }
    const missing = missingPasswordRuleKeys(password)
    if (!password) next.password = 'passwordEmpty'
    else if (missing.length) next.password = missing
    if (!confirm) next.confirm = 'confirmEmpty'
    else if (password && confirm !== password) next.confirm = 'confirmMismatch'
    setErrors(next)
    setFailure(null)
    const firstInvalid = (['email', 'password', 'confirm'] as const).find((f) => next[f])
    if (firstInvalid) return focusField(firstInvalid)

    setBusy(true)
    try {
      await signUp(value, password, confirm)
    } catch (error) {
      const code = errorCode(error)
      const fieldError = FIELD_ERRORS[code]
      if (fieldError) {
        setErrors({ [fieldError.field]: fieldError.message })
        focusField(fieldError.field)
      } else {
        setFailure(code === 'NETWORK' ? 'network' : 'unknown')
      }
      setBusy(false)
    }
  }

  return (
    <form aria-label={signup.formLabel} noValidate onSubmit={onSubmit} className="grid gap-4">
      <AuthField
        label={signup.email}
        placeholder={signup.emailPlaceholder}
        type="email"
        name="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={messageFor('email')}
        inputRef={emailRef}
      />
      <AuthField
        label={signup.password}
        placeholder={signup.passwordPlaceholder}
        type="password"
        name="password"
        autoComplete="new-password"
        required
        maxLength={72}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        hint={signup.passwordHint}
        error={messageFor('password')}
        inputRef={passwordRef}
      />
      <PasswordStrength value={password} />
      <AuthField
        label={signup.confirm}
        placeholder={signup.passwordPlaceholder}
        type="password"
        name="confirm"
        autoComplete="new-password"
        required
        maxLength={72}
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        error={messageFor('confirm')}
        inputRef={confirmRef}
      />
      <Button
        type="submit"
        size="lg"
        className="w-full"
        aria-busy={busy || undefined}
        disabled={busy}
      >
        {signup.submit}
      </Button>
      {failure && <AuthFailure title={signup.failTitle} message={signup[failure]} />}
    </form>
  )
}
