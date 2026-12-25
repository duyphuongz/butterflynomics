import { useId, type ReactNode } from 'react'
import { Bad } from './Feedback'

type ControlProps = {
  id: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
}

export function Field({
  id,
  label,
  help,
  error,
  children,
}: {
  id?: string
  label: ReactNode
  help?: ReactNode
  error?: string
  children: (props: ControlProps) => ReactNode
}) {
  const generated = useId()
  const input = id ?? generated
  const description = [help && input + '-help', error && input + '-error'].filter(Boolean).join(' ')
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={input} className="font-medium">
        {label}
      </label>
      {children({
        id: input,
        'aria-describedby': description || undefined,
        'aria-invalid': error ? true : undefined,
      })}
      {help && (
        <p id={input + '-help'} className="text-xs text-ink-muted">
          {help}
        </p>
      )}
      {error && (
        <p id={input + '-error'} role="alert" className="text-xs">
          <Bad>{error}</Bad>
        </p>
      )}
    </div>
  )
}
