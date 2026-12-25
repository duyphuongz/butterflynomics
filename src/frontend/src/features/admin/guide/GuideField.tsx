import { Bad } from '@/components/common/Feedback'
import { Textarea } from '@/components/ui/textarea'
import { useGuideContent } from './content'
import { fieldId, limitOf, type FieldKey } from './draft'

/** Ô hướng dẫn kèm bộ đếm. Không đặt maxLength để chữ dán vào không bị cắt âm thầm. */
export function GuideField({
  field,
  label,
  value,
  onChange,
  short = false,
  row = false,
  hideLabel = false,
}: {
  field: FieldKey
  label: string
  value: string
  onChange: (value: string) => void
  short?: boolean
  row?: boolean
  hideLabel?: boolean
}) {
  const t = useGuideContent()
  const id = fieldId(field)
  const max = limitOf(field)
  const over = value.length > max
  const near = !over && value.length >= max * 0.9
  return (
    <div
      className={
        row
          ? 'grid gap-1.5 @2xl:grid-cols-[12rem_minmax(0,1fr)] @2xl:gap-4'
          : 'flex flex-col gap-1.5'
      }
    >
      <label
        htmlFor={id}
        className={hideLabel ? 'sr-only' : row ? 'font-medium @2xl:pt-1.5' : 'font-medium'}
      >
        {label}
      </label>
      <div className="flex min-w-0 flex-col gap-1">
        <Textarea
          id={id}
          rows={short ? 1 : 4}
          className={short ? 'min-h-9' : undefined}
          value={value}
          aria-invalid={over || undefined}
          aria-describedby={id + '-count' + (over ? ' ' + id + '-error' : '')}
          onChange={(event) => onChange(event.target.value)}
        />
        <p id={id + '-count'} className="text-xs text-ink-muted tabular-nums">
          {t.characters(value.length, max)}
          <span role="status">{near && <> · {t.near}</>}</span>
        </p>
        {over && (
          <p id={id + '-error'} role="alert" className="text-xs">
            <Bad>{t.over(max)}</Bad>
          </p>
        )}
      </div>
    </div>
  )
}
