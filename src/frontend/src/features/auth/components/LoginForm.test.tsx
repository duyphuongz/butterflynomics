import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { login } from '@/features/auth/content'
import * as authApi from '@/features/auth/services/authApi'
import { setLanguage } from '@/hooks/useLanguage'
import { ApiError } from '@/services/api/errors'
import type { TokenResponse } from '@/types/auth.types'
import { LoginForm } from './LoginForm'

// Giả lập tầng gọi API thay cho mockAuth: form → sessionStore → authApi (giả).
vi.mock('@/features/auth/services/authApi')

const TOKENS: TokenResponse = {
  accessToken: 'a',
  tokenType: 'Bearer',
  expiresIn: 1800,
  refreshToken: 'r',
  refreshExpiresIn: 1_209_600,
}
const EMAIL = 'nguoi-dung@vidu.com'

beforeEach(() => {
  vi.mocked(authApi.login).mockReset()
  vi.mocked(authApi.me).mockResolvedValue({ role: 'USER', userId: 'u1', email: EMAIL })
})

function renderForm() {
  return render(
    <MemoryRouter>
      <LoginForm />
    </MemoryRouter>,
  )
}

async function fill(email: string, password: string) {
  if (email) await userEvent.type(screen.getByLabelText(login.email), email)
  if (password) await userEvent.type(screen.getByLabelText(login.password), password)
}

describe('LoginForm', () => {
  it('có ô email, mật khẩu, ghi nhớ đăng nhập và đúng một nút chính', () => {
    const { container } = renderForm()
    expect(screen.getByLabelText(login.email)).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText(login.password)).toHaveAttribute('type', 'password')
    expect(screen.getByRole('checkbox', { name: login.remember })).not.toBeChecked()
    expect(container.querySelectorAll('[data-slot="button"][data-variant="default"]')).toHaveLength(
      1,
    )
  })

  it('gửi rỗng báo lỗi bằng chữ và focus ô đầu tiên', async () => {
    renderForm()
    await userEvent.click(screen.getByRole('button', { name: login.submit }))
    const email = screen.getByLabelText(login.email)
    expect(email).toHaveAttribute('aria-invalid', 'true')
    expect(email).toHaveAccessibleDescription(login.errors.emailEmpty)
    expect(screen.getByLabelText(login.password)).toHaveAccessibleDescription(
      login.errors.passwordEmpty,
    )
    expect(email).toHaveFocus()
  })

  it('email sai định dạng', async () => {
    renderForm()
    await fill('abc', 'x')
    await userEvent.click(screen.getByRole('button', { name: login.submit }))
    expect(screen.getByText(login.errors.emailInvalid)).toBeInTheDocument()
  })

  it('sai mật khẩu: hiện thông báo không đăng nhập được', async () => {
    vi.mocked(authApi.login).mockRejectedValue(new ApiError(401, 'INVALID_CREDENTIALS', 'x'))
    renderForm()
    await fill(EMAIL, 'sai-mat-khau')
    await userEvent.click(screen.getByRole('button', { name: login.submit }))
    expect(await screen.findByRole('status')).toHaveTextContent(login.failBody)
  })

  it('đổi cả lỗi máy chủ và nhãn đăng nhập mà không gửi lại thông tin', async () => {
    vi.mocked(authApi.login).mockRejectedValue(new ApiError(401, 'INVALID_CREDENTIALS', 'x'))
    setLanguage('en')
    renderForm()
    await userEvent.type(screen.getByLabelText('Email'), EMAIL)
    await userEvent.type(screen.getByLabelText('Password'), 'x')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Incorrect email or password.')
    act(() => setLanguage('vi'))
    expect(screen.getByRole('status')).toHaveTextContent(login.failBody)
    expect(screen.getByLabelText(login.email)).toHaveValue(EMAIL)
    expect(authApi.login).toHaveBeenCalledTimes(1)
  })

  it('mất kết nối: báo không kết nối được máy chủ', async () => {
    vi.mocked(authApi.login).mockRejectedValue(new ApiError(0, 'NETWORK', 'x'))
    renderForm()
    await fill(EMAIL, 'Abc!2345')
    await userEvent.click(screen.getByRole('button', { name: login.submit }))
    expect(await screen.findByRole('status')).toHaveTextContent(login.network)
  })

  it('đúng tài khoản, có ghi nhớ: gọi API đúng tham số và nhớ email cho lần sau', async () => {
    vi.mocked(authApi.login).mockResolvedValue(TOKENS)
    const first = renderForm()
    await fill(EMAIL, 'Abc!2345')
    await userEvent.click(screen.getByRole('checkbox', { name: login.remember }))
    await userEvent.click(screen.getByRole('button', { name: login.submit }))
    expect(authApi.login).toHaveBeenCalledWith(EMAIL, 'Abc!2345')
    expect(localStorage.getItem('bfn.refreshToken')).toBe('r')
    first.unmount()

    renderForm()
    expect(screen.getByLabelText(login.email)).toHaveValue(EMAIL)
    expect(screen.getByLabelText(login.password)).toHaveValue('')
    expect(screen.getByRole('checkbox', { name: login.remember })).toBeChecked()
  })
})
