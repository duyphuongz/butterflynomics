import { Check } from 'lucide-react'

/** Nhóm nút chọn một, dựng trên radio gốc: Tab vào nhóm, mũi tên đổi lựa chọn. */
export function Choice<T extends string>({
  legend,
  name,
  value,
  options,
  onChange,
}: {
  legend: string
  name: string
  value: T | null
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <label
            key={option.value}
            className="relative flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 hover:bg-muted has-checked:hover:bg-secondary has-checked:border-transparent has-checked:bg-secondary has-checked:font-medium has-checked:text-secondary-foreground has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {value === option.value && <Check aria-hidden className="size-3.5 shrink-0" />}
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
