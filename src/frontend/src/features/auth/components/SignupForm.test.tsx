import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { signup } from '@/features/auth/content'
import * as authApi from '@/features/auth/services/authApi'
import { setLanguage } from '@/hooks/useLanguage'
import { ApiError } from '@/services/api/errors'
import { SignupForm } from './SignupForm'

vi.mock('@/features/auth/services/authApi')

function renderForm() {
  return render(
    <MemoryRouter>
      <SignupForm />
    </MemoryRouter>,
  )
}

async function fill(email: string, password: string, confirm: string) {
  if (email) await userEvent.type(screen.getByLabelText(signup.email), email)
  if (password)
    await userEvent.type(screen.getByLabelText(signup.password, { exact: true }), password)
  if (confirm) await userEvent.type(screen.getByLabelText(signup.confirm), confirm)
}

const submit = () => userEvent.click(screen.getByRole('button', { name: signup.submit }))

describe('SignupForm', () => {
  it('có ba ô nhập và đúng một nút chính', () => {
    const { container } = renderForm()
    expect(screen.getByLabelText(signup.email)).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText(signup.password, { exact: true })).toHaveAttribute(
      'type',
      'password',
    )
    expect(screen.getByLabelText(signup.confirm)).toHaveAttribute('type', 'password')
    expect(container.querySelectorAll('[data-slot="button"][data-variant="default"]')).toHaveLength(
      1,
    )
  })

  it('gửi rỗng báo lỗi cả ba ô và focus ô đầu tiên', async () => {
    renderForm()
    await submit()
    expect(screen.getByLabelText(signup.email)).toHaveFocus()
    expect(screen.getByText(signup.errors.emailEmpty)).toBeInTheDocument()
    expect(screen.getByText(signup.errors.passwordEmpty)).toBeInTheDocument()
    expect(screen.getByText(signup.errors.confirmEmpty)).toBeInTheDocument()
  })

  it('mật khẩu nhập lại không khớp', async () => {
    renderForm()
    await fill('moi@vidu.com', 'Abc!2345', 'Abc!9999')
    await submit()
    const confirm = screen.getByLabelText(signup.confirm)
    expect(confirm).toHaveAccessibleDescription(signup.errors.confirmMismatch)
    expect(confirm).toHaveFocus()
  })

  it('mật khẩu yếu báo thiếu yêu cầu nào và chặn gửi', async () => {
    renderForm()
    await fill('moi@vidu.com', 'abc', 'abc')
    await submit()
    const password = screen.getByLabelText(signup.password, { exact: true })
    expect(password).toHaveAttribute('aria-invalid', 'true')
    expect(
      screen.getByText('Mật khẩu còn thiếu: tối thiểu 8 ký tự, chữ viết hoa, ký tự đặc biệt.'),
    ).toBeInTheDocument()
    expect(password).toHaveFocus()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('thanh độ mạnh cập nhật theo từng ký tự gõ', async () => {
    const { container } = renderForm()
    const filled = () => container.querySelectorAll('[data-filled]').length
    expect(screen.queryByText(/Độ mạnh/)).not.toBeInTheDocument()
    const input = screen.getByLabelText(signup.password, { exact: true })
    await userEvent.type(input, 'abc')
    expect(filled()).toBe(1)
    expect(screen.getByText(/Độ mạnh/)).toHaveTextContent('Độ mạnh: Yếu')
    await userEvent.type(input, 'D!12')
    expect(screen.getByText(/Độ mạnh/)).toHaveTextContent('Độ mạnh: Trung bình')
    await userEvent.type(input, 'x')
    expect(filled()).toBe(4)
    expect(screen.getByText(/Độ mạnh/)).toHaveTextContent('Độ mạnh: Mạnh')
  })

  it('dịch lỗi, yêu cầu còn thiếu và độ mạnh khi đổi sang tiếng Anh', async () => {
    renderForm()
    await fill('abc', 'abc', '')
    await submit()
    act(() => setLanguage('en'))
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
      'Check the email address and try again.',
    )
    const password = screen.getByLabelText('Password')
    expect(password).toHaveValue('abc')
    expect(password).toHaveAccessibleDescription(
      /Your password needs at least 8 characters, an uppercase letter, and a special character\./,
    )
    expect(screen.getByLabelText('Confirm password')).toHaveAccessibleDescription(
      'Enter your password again.',
    )
    expect(screen.getByText(/Strength/)).toHaveTextContent('Strength: Weak')
  })

  it('email đã dùng: lỗi hiện ngay dưới ô email', async () => {
    vi.mocked(authApi.register).mockRejectedValue(new ApiError(409, 'EMAIL_ALREADY_USED', 'x'))
    renderForm()
    await fill('da-co@vidu.com', 'Abc!2345', 'Abc!2345')
    await submit()
    const email = screen.getByLabelText(signup.email)
    expect(await screen.findByText(signup.errors.emailTaken)).toBeInTheDocument()
    expect(email).toHaveAccessibleDescription(signup.errors.emailTaken)
    expect(email).toHaveFocus()
  })

  it('email mới: gọi API đăng ký với đủ ba trường', async () => {
    vi.mocked(authApi.register).mockResolvedValue({
      accessToken: 'a',
      tokenType: 'Bearer',
      expiresIn: 1800,
      refreshToken: 'r',
      refreshExpiresIn: 1_209_600,
    })
    vi.mocked(authApi.me).mockResolvedValue({ role: 'USER', userId: 'u1', email: 'moi@vidu.com' })
    renderForm()
    await fill('moi@vidu.com', 'Abc!2345', 'Abc!2345')
    await submit()
    expect(authApi.register).toHaveBeenCalledWith('moi@vidu.com', 'Abc!2345', 'Abc!2345')
    expect(sessionStorage.getItem('bfn.refreshToken')).toBe('r')
  })
})
