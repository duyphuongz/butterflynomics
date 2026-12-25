import type { ReactNode } from 'react'

/** Thanh nền theo tỉ lệ, kiểu ShareBarList của mẫu nhưng bỏ vạch cuối, vì vạch cắt ngang chữ. */
export function ShareBars({
  label,
  rows,
}: {
  label: string
  rows: { key?: string; label: ReactNode; note?: string; value: number; text: string }[]
}) {
  return (
    <ul aria-label={label} className="flex flex-col gap-0.5 py-1">
      {rows.map((row) => (
        <li
          key={row.key ?? String(row.label)}
          className="relative flex min-h-11 [overflow-wrap:anywhere] items-center justify-between gap-2 px-4"
        >
          <div
            aria-hidden
            className="absolute inset-y-0 left-0 rounded-r-sm bg-linear-to-r from-(--chart-2)/8 to-(--chart-2)/30"
            style={{
              width: `calc((100% - 4.5rem) * ${Math.max(0, Math.min(row.value, 100)) / 100})`,
            }}
          />
          <span className="relative">
            {row.label}
            {row.note && <span className="ml-2 text-xs text-ink-muted">{row.note}</span>}
          </span>
          <span className="relative shrink-0 font-medium tabular-nums">{row.text}</span>
        </li>
      ))}
    </ul>
  )
}

export type Stat = { label: string; note?: string; value: ReactNode; foot?: ReactNode }
export const Stats = ({
  rows,
  className = 'grid-cols-2 @2xl:grid-cols-4',
}: {
  rows: Stat[]
  className?: string
}) => (
  <ul className={`grid gap-6 p-4 ${className}`}>
    {rows.map((r) => (
      <li key={r.label} className="flex min-w-0 flex-col gap-1 [overflow-wrap:anywhere]">
        <p className="font-medium">{r.label}</p>
        {r.note && <p className="text-xs text-ink-muted">{r.note}</p>}
        <p className="text-2xl font-semibold tabular-nums">{r.value}</p>
        {r.foot != null && (
          <p className="flex items-center gap-1 text-xs text-ink-muted">{r.foot}</p>
        )}
      </li>
    ))}
  </ul>
)
