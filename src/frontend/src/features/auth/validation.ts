import { getAuthContent, type passwordRules } from '@/features/auth/content'
import { getLanguage } from '@/hooks/useLanguage'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// Unicode để chữ có dấu tiếng Việt không bị tính là ký tự đặc biệt.
const UPPER_RE = /\p{Lu}/u
const LOWER_RE = /\p{Ll}/u
const DIGIT_RE = /\p{N}/u
const SPECIAL_RE = /[^\p{L}\p{N}\s]/u

export const PASSWORD_MIN = 8

/** Lưu mã lỗi để đổi ngôn ngữ mà không cần gửi lại form. */
export function emailIssue(value: string): 'emailEmpty' | 'emailInvalid' | undefined {
  if (!value) return 'emailEmpty'
  if (!EMAIL_RE.test(value)) return 'emailInvalid'
  return undefined
}

/** Các yêu cầu bắt buộc của mật khẩu đăng ký mà giá trị còn thiếu. */
export type PasswordRule = keyof typeof passwordRules
export function missingPasswordRuleKeys(value: string): PasswordRule[] {
  const missing: PasswordRule[] = []
  if (value.length < PASSWORD_MIN) missing.push('minLength')
  if (!UPPER_RE.test(value)) missing.push('upper')
  if (!SPECIAL_RE.test(value)) missing.push('special')
  return missing
}

function ruleLabels(keys: PasswordRule[], language = getLanguage()): string[] {
  const { passwordRules } = getAuthContent(language)
  return keys.map((key) => passwordRules[key])
}

export function missingPasswordRules(value: string, language = getLanguage()): string[] {
  return ruleLabels(missingPasswordRuleKeys(value), language)
}

export function formatMissingRules(keys: PasswordRule[], language = getLanguage()): string {
  const missing = ruleLabels(keys, language)
  return language === 'en' ? new Intl.ListFormat('en').format(missing) : missing.join(', ')
}

/** Độ mạnh 0–4. 0 khi rỗng; chỉ đạt 3–4 khi đủ yêu cầu bắt buộc. */
export function passwordStrength(value: string): 0 | 1 | 2 | 3 | 4 {
  if (!value) return 0
  const points = [
    value.length >= PASSWORD_MIN,
    UPPER_RE.test(value),
    LOWER_RE.test(value),
    DIGIT_RE.test(value),
    SPECIAL_RE.test(value),
    value.length >= 12,
  ].filter(Boolean).length
  if (missingPasswordRuleKeys(value).length > 0) return points >= 3 ? 2 : 1
  return points >= 5 ? 4 : 3
}
