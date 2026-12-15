import { useId, type ComponentProps, type Ref } from 'react'
import { Input } from '@/components/ui/input'

type Props = ComponentProps<'input'> & {
  label: string
  hint?: string
  error?: string
  inputRef?: Ref<HTMLInputElement>
}

/** Một ô của form đăng nhập/đăng ký: nhãn, ô nhập, lỗi, gợi ý (gắn với ô qua aria-describedby). */
export function AuthField({ label, hint, error, inputRef, ...input }: Props) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <Input
        {...input}
        id={id}
        ref={inputRef}
        className="h-9"
        aria-invalid={error ? true : undefined}
        aria-describedby={[errorId, hintId].filter(Boolean).join(' ') || undefined}
      />
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  )
}
