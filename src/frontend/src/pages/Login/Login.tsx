import { nav } from '@/config/siteContent'
import { AuthLayout, LoginForm, MockAccountNotice, getAuthContent } from '@/features/auth'
import { useLanguage } from '@/hooks/useLanguage'

export function Login() {
  const { login } = getAuthContent(useLanguage())
  return (
    <AuthLayout
      title={login.title}
      subtitle={login.subtitle}
      switchTo={{ text: login.switchText, label: login.switchLink, href: nav.signup.href }}
    >
      {__MOCK_API__ && <MockAccountNotice />}
      <LoginForm />
    </AuthLayout>
  )
}
