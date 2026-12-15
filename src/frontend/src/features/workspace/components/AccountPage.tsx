import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useSession } from '@/features/auth'
import { ChangePasswordForm } from '@/features/workspace/components/ChangePasswordForm'
import { useWorkspaceContent } from '@/features/workspace/content'

export function AccountPage() {
  const { changePassword, workspace } = useWorkspaceContent()
  const session = useSession()
  const email = session.status === 'authenticated' ? session.user.email : ''

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          {workspace.account.title}
        </h1>
        <p className="text-sm text-muted-foreground">{workspace.account.description}</p>
      </div>
      <div className="grid max-w-2xl gap-4">
        <Card className="shadow-none">
          <CardHeader>
            <CardTitle>{workspace.account.infoTitle}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-1 text-sm">
              <dt className="text-muted-foreground">{workspace.account.email}</dt>
              <dd className="font-medium">{email}</dd>
            </dl>
          </CardContent>
        </Card>
        <Card className="shadow-none">
          <CardHeader>
            <CardTitle>
              <h2>{changePassword.title}</h2>
            </CardTitle>
            <CardDescription>{changePassword.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <ChangePasswordForm />
          </CardContent>
        </Card>
      </div>
    </>
  )
}
