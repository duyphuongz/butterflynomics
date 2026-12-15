import { describe, expect, it } from 'vitest'
import { mapChangePasswordError } from './changePasswordErrors'
import { changePassword } from './content'

describe('mapChangePasswordError', () => {
  it('sai mật khẩu cũ: lỗi dưới ô mật khẩu hiện tại', () => {
    expect(mapChangePasswordError('CURRENT_PASSWORD_INCORRECT')).toEqual({
      field: 'oldPassword',
      message: changePassword.errors.oldIncorrect,
    })
  })

  it('xác nhận không khớp: lỗi dưới ô nhập lại', () => {
    expect(mapChangePasswordError('PASSWORD_CONFIRMATION_MISMATCH').field).toBe('confirm')
  })

  it('mất mạng và lỗi lạ: thông báo chung, không gắn ô', () => {
    expect(mapChangePasswordError('NETWORK')).toEqual({ message: changePassword.errors.network })
    expect(mapChangePasswordError('HTTP_500')).toEqual({ message: changePassword.errors.unknown })
  })
})
