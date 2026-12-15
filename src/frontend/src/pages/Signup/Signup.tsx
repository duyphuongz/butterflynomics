import { nav } from '@/config/siteContent'
import { AuthLayout, SignupForm, getAuthContent } from '@/features/auth'
import { useLanguage } from '@/hooks/useLanguage'

export function Signup() {
  const { signup } = getAuthContent(useLanguage())
  return (
    <AuthLayout
      title={signup.title}
      subtitle={signup.subtitle}
      switchTo={{ text: signup.switchText, label: signup.switchLink, href: nav.login.href }}
    >
      <SignupForm />
    </AuthLayout>
  )
}
