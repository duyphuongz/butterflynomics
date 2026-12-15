import { getAuthContent } from '@/features/auth/content'
import { passwordStrength } from '@/features/auth/validation'
import { useLanguage } from '@/hooks/useLanguage'
import { cx } from '@/utils/cx'

const STEPS = [1, 2, 3, 4] as const

/** Thanh 4 nấc một màu (không dùng đỏ/xanh lá: hai màu đó dành cho chiều tác động), luôn kèm chữ. */
export function PasswordStrength({ value }: { value: string }) {
  const { signup } = getAuthContent(useLanguage())
  const level = passwordStrength(value)
  if (level === 0) return null
  const text = signup.strengthLevels[level - 1]
  return (
    <div className="flex items-center gap-3">
      <div aria-hidden="true" className="grid flex-1 grid-cols-4 gap-1">
        {STEPS.map((s) => (
          <span
            key={s}
            data-filled={s <= level || undefined}
            className={cx('block h-1.5 rounded-full', s <= level ? 'bg-primary' : 'bg-input')}
          />
        ))}
      </div>
      <p className="min-w-[130px] text-right text-xs text-muted-foreground" aria-live="polite">
        {signup.strengthLabel}: <span className="text-foreground">{text}</span>
      </p>
    </div>
  )
}
