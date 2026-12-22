import { useTheme } from 'next-themes'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useWorkspaceContent } from '@/features/workspace/content'
import { setLanguage, useLanguage, type Language } from '@/hooks/useLanguage'

type Choice<T extends string> = { value: T; label: string }

function ChoiceGroup<T extends string>({
  label,
  value,
  choices,
  onChoose,
}: {
  label: string
  value: T | undefined
  choices: Choice<T>[]
  onChoose: (value: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {choices.map((choice) => (
        <Button
          key={choice.value}
          type="button"
          variant={value === choice.value ? 'default' : 'outline'}
          aria-pressed={value === choice.value}
          onClick={() => onChoose(choice.value)}
        >
          {choice.label}
        </Button>
      ))}
    </div>
  )
}

export function SettingsPage() {
  const { workspace } = useWorkspaceContent()
  const copy = workspace.settings
  const { theme, setTheme } = useTheme()
  const language = useLanguage()

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">{copy.title}</h1>
        <p className="text-sm text-muted-foreground">{copy.description}</p>
      </div>
      <div className="grid max-w-2xl gap-4">
        <Card className="shadow-none">
          <CardHeader>
            <CardTitle>
              <h2>{copy.themeTitle}</h2>
            </CardTitle>
            <CardDescription>{copy.themeDescription}</CardDescription>
          </CardHeader>
          <CardContent>
            <ChoiceGroup
              label={copy.themeLabel}
              value={theme}
              choices={[
                { value: 'light', label: copy.light },
                { value: 'dark', label: copy.dark },
                { value: 'system', label: copy.system },
              ]}
              onChoose={setTheme}
            />
          </CardContent>
        </Card>
        <Card className="shadow-none">
          <CardHeader>
            <CardTitle>
              <h2>{copy.languageTitle}</h2>
            </CardTitle>
            <CardDescription>{copy.languageDescription}</CardDescription>
          </CardHeader>
          <CardContent>
            <ChoiceGroup<Language>
              label={copy.languageLabel}
              value={language}
              choices={[
                { value: 'vi', label: copy.vi },
                { value: 'en', label: copy.en },
              ]}
              onChoose={setLanguage}
            />
          </CardContent>
        </Card>
      </div>
    </>
  )
}
