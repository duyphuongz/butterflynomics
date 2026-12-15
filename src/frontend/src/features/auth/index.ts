// API công khai của tính năng đăng nhập/đăng ký: pages/, routes/, main.tsx chỉ import từ đây.
export { AuthLayout } from './components/AuthLayout'
export { LoginForm } from './components/LoginForm'
export { MockAccountNotice } from './components/MockAccountNotice'
export { SignupForm } from './components/SignupForm'
export { getAuthContent, login, session as sessionContent, signup } from './content'
export { bootstrapSession, changePassword, signOut, type Session } from './session/sessionStore'
export { useSession } from './session/useSession'
export { safeNext } from './session/safeNext'
export {
  formatMissingRules,
  missingPasswordRuleKeys,
  missingPasswordRules,
  type PasswordRule,
} from './validation'
