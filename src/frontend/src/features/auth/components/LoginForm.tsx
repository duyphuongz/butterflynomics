import { useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { AuthFailure } from '@/features/auth/components/AuthFailure'
import { AuthField } from '@/features/auth/components/AuthField'
import { getAuthContent } from '@/features/auth/content'
import { readRememberedEmail, saveRememberedEmail } from '@/features/auth/services/rememberedEmail'
import { signIn } from '@/features/auth/session/sessionStore'
import { emailIssue } from '@/features/auth/validation'
import { useLanguage } from '@/hooks/useLanguage'
import { errorCode } from '@/services/api/errors'

type Errors = { email?: ReturnType<typeof emailIssue>; password?: 'passwordEmpty' }

/** Đổi mã lỗi backend thành câu cho người dùng. */
function failMessage(code: string, login: ReturnType<typeof getAuthContent>['login']): string {
  switch (code) {
    case 'INVALID_CREDENTIALS':
      return login.failBody
    case 'ACCOUNT_DISABLED':
      return login.disabledBody
    case 'NETWORK':
      return login.network
    default:
      return login.unknown
  }
}

/**
 * Đăng nhập thành công thì form KHÔNG tự chuyển trang: phiên đổi sang authenticated,
 * GuestOnly (bọc trang này) thấy và chuyển tới `next` hoặc workspace.
 */
export function LoginForm() {
  const { login } = getAuthContent(useLanguage())
  const [remembered] = useState(readRememberedEmail)
  const [email, setEmail] = useState(remembered)
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(remembered !== '')
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const value = email.trim()
    const next: Errors = { email: emailIssue(value) }
    if (!password) next.password = 'passwordEmpty'
    setErrors(next)
    setFailure(null)
    if (next.email) return emailRef.current?.focus()
    if (next.password) return passwordRef.current?.focus()

    setBusy(true)
    try {
      await signIn(value, password, remember)
      saveRememberedEmail(remember ? value : null)
    } catch (error) {
      setFailure(errorCode(error))
      setBusy(false)
    }
  }

  return (
    <form aria-label={login.formLabel} noValidate onSubmit={onSubmit} className="grid gap-4">
      <AuthField
        label={login.email}
        placeholder={login.emailPlaceholder}
        type="email"
        name="email"
        autoComplete="username"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={errors.email && login.errors[errors.email]}
        inputRef={emailRef}
      />
      <AuthField
        label={login.password}
        placeholder={login.passwordPlaceholder}
        type="password"
        name="password"
        autoComplete="current-password"
        required
        maxLength={72}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={errors.password && login.errors[errors.password]}
        inputRef={passwordRef}
      />
      <label className="flex items-center gap-2 justify-self-start text-sm">
        <input
          type="checkbox"
          name="remember"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
          className="size-4 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2"
        />
        {login.remember}
      </label>
      <Button
        type="submit"
        size="lg"
        className="w-full"
        aria-busy={busy || undefined}
        disabled={busy}
      >
        {login.submit}
      </Button>
      {failure && <AuthFailure title={login.failTitle} message={failMessage(failure, login)} />}
    </form>
  )
}
