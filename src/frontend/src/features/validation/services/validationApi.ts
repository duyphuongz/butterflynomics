import { request } from '@/services/api/client'
import type { ValidationReport } from '@/types/validation.types'

/** Công khai, không cần đăng nhập. null: chưa chạy backtest. */
export const getValidation = () => request<ValidationReport | null>('/validation')
