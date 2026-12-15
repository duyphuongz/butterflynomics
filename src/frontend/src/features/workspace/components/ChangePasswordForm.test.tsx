import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { setLanguage } from '@/hooks/useLanguage'
import { ChangePasswordForm } from './ChangePasswordForm'

it('đổi ngôn ngữ của lỗi đang hiện và giữ dữ liệu trên form đổi mật khẩu', async () => {
  const user = userEvent.setup()
  setLanguage('en')
  render(<ChangePasswordForm />)
  await user.type(screen.getByLabelText('New password'), 'abc')
  await user.click(screen.getByRole('button', { name: 'Change password' }))
  expect(screen.getByLabelText('Current password')).toHaveAccessibleDescription(
    'Enter your current password.',
  )
  expect(screen.getByLabelText('New password')).toHaveAccessibleDescription(
    /Your new password needs at least 8 characters, an uppercase letter, and a special character\./,
  )
  act(() => setLanguage('vi'))
  expect(screen.getByLabelText('Mật khẩu mới')).toHaveValue('abc')
  expect(screen.getByLabelText('Mật khẩu mới')).toHaveAccessibleDescription(
    /Mật khẩu mới còn thiếu: tối thiểu 8 ký tự, chữ viết hoa, ký tự đặc biệt\./,
  )
  expect(screen.getByLabelText('Mật khẩu hiện tại')).toHaveFocus()
})
