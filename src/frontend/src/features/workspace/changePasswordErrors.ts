import { changePassword } from '@/features/workspace/content'

export type ChangePasswordField = 'oldPassword' | 'newPassword' | 'confirm'

/** Lỗi gắn với một ô (field) hoặc lỗi chung của form (field = undefined). */
export type MappedError = { field?: ChangePasswordField; message: string }

/** Đổi mã lỗi backend thành chỗ hiện lỗi và câu chữ. Hàm thuần, test riêng được. */
export function mapChangePasswordError(code: string, errors = changePassword.errors): MappedError {
  switch (code) {
    case 'CURRENT_PASSWORD_INCORRECT':
      return { field: 'oldPassword', message: errors.oldIncorrect }
    case 'PASSWORD_CONFIRMATION_MISMATCH':
      return { field: 'confirm', message: errors.confirmMismatch }
    case 'INVALID_PASSWORD':
      return { field: 'newPassword', message: errors.newRejected }
    case 'NETWORK':
      return { message: errors.network }
    default:
      return { message: errors.unknown }
  }
}
