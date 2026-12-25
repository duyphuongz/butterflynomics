// Nội dung trang đăng nhập, đăng ký và trạng thái phiên.
import type { Language } from '@/hooks/useLanguage'

export const fieldErrors = {
  emailEmpty: 'Nhập email.',
  emailInvalid: 'Email không hợp lệ. Kiểm tra lại địa chỉ.',
  passwordEmpty: 'Nhập mật khẩu.',
}

/** Chữ mờ trong ô trống của hai form. */
const placeholders = {
  emailPlaceholder: 'email@vidu.com',
  passwordPlaceholder: '••••••••••••',
}

/** Lỗi chung của hai form khi gọi máy chủ. */
const serverErrors = {
  network: 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.',
  unknown: 'Máy chủ gặp lỗi. Thử lại sau ít phút.',
}

export const login = {
  title: 'Đăng nhập',
  subtitle: 'Nhập email và mật khẩu để vào không gian làm việc.',
  formLabel: 'Đăng nhập',
  email: 'Email',
  password: 'Mật khẩu',
  remember: 'Ghi nhớ đăng nhập',
  submit: 'Đăng nhập',
  errors: fieldErrors,
  failTitle: 'Không đăng nhập được',
  failBody: 'Email hoặc mật khẩu không đúng. Kiểm tra lại rồi thử lần nữa.',
  disabledBody: 'Tài khoản này đã bị khóa. Liên hệ quản trị viên để mở lại.',
  ...serverErrors,
  ...placeholders,
  switchText: 'Chưa có tài khoản?',
  switchLink: 'Đăng ký',
}

export const passwordRules = {
  minLength: 'tối thiểu 8 ký tự',
  upper: 'chữ viết hoa',
  special: 'ký tự đặc biệt',
}

export const signup = {
  title: 'Đăng ký',
  subtitle: 'Tạo tài khoản bằng email và mật khẩu.',
  formLabel: 'Đăng ký',
  email: 'Email',
  password: 'Mật khẩu',
  confirm: 'Nhập lại mật khẩu',
  submit: 'Đăng ký',
  passwordHint: 'Tối thiểu 8 ký tự, có chữ viết hoa và ký tự đặc biệt.',
  strengthLabel: 'Độ mạnh',
  strengthLevels: ['Yếu', 'Trung bình', 'Khá', 'Mạnh'],
  errors: {
    ...fieldErrors,
    passwordWeak: 'Mật khẩu còn thiếu: ',
    passwordRejected: 'Máy chủ không nhận mật khẩu này. Thử mật khẩu khác.',
    confirmEmpty: 'Nhập lại mật khẩu.',
    confirmMismatch: 'Mật khẩu nhập lại không khớp. Kiểm tra lại.',
    emailTaken: 'Email này đã được đăng ký. Đăng nhập hoặc dùng email khác.',
  },
  failTitle: 'Không đăng ký được',
  ...serverErrors,
  ...placeholders,
  switchText: 'Đã có tài khoản?',
  switchLink: 'Đăng nhập',
}

/** Chỉ hiện ở chế độ mock (pnpm dev:mock): không có backend thật. */
export const mockNotice = {
  title: 'Chế độ mock: dữ liệu giả, không có máy chủ',
  body: 'Đăng nhập bằng một trong hai tài khoản thử dưới đây, hoặc đăng ký tài khoản mới (chỉ lưu trong trình duyệt này).',
  user: 'Người dùng',
  admin: 'Quản trị viên',
  passwordLabel: 'Mật khẩu',
}

export const session = {
  pending: 'Đang kiểm tra phiên đăng nhập…',
}

const vi = { fieldErrors, passwordRules, login, signup, mockNotice, session }

const fieldErrorsEn = {
  emailEmpty: 'Enter your email address.',
  emailInvalid: 'Check the email address and try again.',
  passwordEmpty: 'Enter your password.',
}

const sharedEn = {
  email: 'Email',
  password: 'Password',
  emailPlaceholder: 'email@example.com',
  passwordPlaceholder: placeholders.passwordPlaceholder,
  network: 'Could not reach the server. Check your connection and try again.',
  unknown: 'The server encountered an error. Try again in a few minutes.',
}

const en: typeof vi = {
  fieldErrors: fieldErrorsEn,
  passwordRules: {
    minLength: 'at least 8 characters',
    upper: 'an uppercase letter',
    special: 'a special character',
  },
  login: {
    ...sharedEn,
    title: 'Sign in',
    subtitle: 'Enter your email and password to access your workspace.',
    formLabel: 'Sign in',
    remember: 'Keep me signed in',
    submit: 'Sign in',
    errors: fieldErrorsEn,
    failTitle: 'Could not sign in',
    failBody: 'Incorrect email or password. Check your details and try again.',
    disabledBody: 'This account is locked. Contact your administrator to unlock it.',
    switchText: 'Don’t have an account?',
    switchLink: 'Sign up',
  },
  signup: {
    ...sharedEn,
    title: 'Sign up',
    subtitle: 'Create an account with your email and password.',
    formLabel: 'Sign up',
    confirm: 'Confirm password',
    submit: 'Sign up',
    passwordHint:
      'Use at least 8 characters, including an uppercase letter and a special character.',
    strengthLabel: 'Strength',
    strengthLevels: ['Weak', 'Fair', 'Good', 'Strong'],
    errors: {
      ...fieldErrorsEn,
      passwordWeak: 'Your password needs ',
      passwordRejected: 'The server rejected this password. Try a different one.',
      confirmEmpty: 'Enter your password again.',
      confirmMismatch: 'The passwords do not match. Check both entries.',
      emailTaken: 'This email is already registered. Sign in or use a different address.',
    },
    failTitle: 'Could not create your account',
    switchText: 'Already have an account?',
    switchLink: 'Sign in',
  },
  mockNotice: {
    title: 'Demo mode with sample data',
    body: 'Sign in with either test account below or create an account. Data stays in this browser and is not sent to a server.',
    user: 'User',
    admin: 'Administrator',
    passwordLabel: 'Password',
  },
  session: { pending: 'Checking your session…' },
}

export function getAuthContent(language: Language) {
  return language === 'en' ? en : vi
}
