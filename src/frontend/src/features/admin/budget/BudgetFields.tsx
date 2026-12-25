import { Field } from '@/components/common/Field'
import { Bad } from '@/components/common/Feedback'
import { Panel } from '@/components/common/Panel'
import { Input } from '@/components/ui/input'
import { costForecast, reachDay } from '@/features/admin/forecast'
import { adminDate, usd } from '@/features/admin/format'
import { isAmount, numberFields, rungKinds, type NumberField } from './config'
import { useBudgetCopy } from './content'
import { parseNumber, type Edits, type FieldError } from './draft'
import { peakDay, shortDay, type Usage } from './present'

type Props = {
  values: Edits
  errors: Record<string, FieldError>
  onEdit: (field: string, value: string) => void
  usage: Usage
  month: number
}

function useErrorText() {
  const { t } = useBudgetCopy()
  return (error?: FieldError) =>
    error && (error.kind === 'range' ? t.range(error.min, error.max) : t.order(error.percent))
}

export function SpendingPanel({ values, errors, onEdit, usage, month }: Props) {
  const { t, language } = useBudgetCopy()
  const errorText = useErrorText()
  const peak = peakDay(usage.days)
  const help = (field: NumberField) =>
    field !== 'dailyUsd'
      ? t.help[field]
      : peak
        ? t.peak(usd(peak.costUsd), adminDate(peak.date, language))
        : t.noSpend
  return (
    <Panel title={t.spending} note={t.spendingNote}>
      <div className="grid gap-x-6 gap-y-5 p-4 @md:grid-cols-2 @3xl:grid-cols-3">
        {numberFields.map((field) => {
          const error = errorText(errors[field])
          return (
            <Field
              key={field}
              id={field}
              label={t.fields[field](month)}
              help={error ? undefined : help(field)}
              error={error}
            >
              {(props) => (
                <div className="flex items-center gap-2">
                  <Input
                    {...props}
                    className="w-28"
                    inputMode={isAmount(field) ? 'decimal' : 'numeric'}
                    autoComplete="off"
                    value={values[field]}
                    onChange={(e) => onEdit(field, e.target.value)}
                  />
                  <span className="text-ink-muted">
                    {isAmount(field) ? 'USD' : t.items(Number(values[field]))}
                  </span>
                </div>
              )}
            </Field>
          )
        })}
      </div>
    </Panel>
  )
}

export function RungsPanel({ values, errors, onEdit, usage, month }: Props) {
  const { t, costs } = useBudgetCopy()
  const errorText = useErrorText()
  const forecast = costForecast(usage.days, usage.asOf)
  const limit =
    parseNumber('monthlyUsd', values.monthlyUsd) + parseNumber('extraUsd', values.extraUsd)
  const when = (amount: number) => {
    const day = reachDay(amount, usage.spentUsd, forecast)
    if (day === 'hit') return <Bad>{costs.hit}</Bad>
    if (day === 'unknown') return costs.insufficient
    return day === 'never' ? costs.never : t.around(shortDay(day, month))
  }
  return (
    <Panel title={costs.rungs} note={t.rungsNote}>
      <ol className="divide-y">
        {rungKinds.map((kind, i) => {
          const field = `rungs.${kind}.percent`
          const toggle = `rungs.${kind}.enabled`
          const on = values[toggle] === 'true'
          const error = on || errors[field]?.kind === 'range' ? errorText(errors[field]) : undefined
          const percent = parseNumber('percent', values[field])
          const amount = (limit * percent) / 100
          return (
            <li
              key={kind}
              className="grid gap-3 p-4 @2xl:grid-cols-[1fr_11rem_9rem] @2xl:items-center"
            >
              {/* Ô chọn viết theo bản mẫu: Checkbox chung dùng cỡ chữ của Design System đang tạm ngưng. */}
              <label className="flex min-w-0 items-start gap-2.5">
                <input
                  id={toggle}
                  type="checkbox"
                  className="mt-0.5 size-4 shrink-0 accent-(--primary)"
                  aria-labelledby={toggle + '-name'}
                  aria-describedby={toggle + '-note'}
                  checked={on}
                  onChange={(e) => onEdit(toggle, String(e.target.checked))}
                />
                <span>
                  <span id={toggle + '-name'} className="font-medium">
                    {i + 1}. {costs[kind]}
                  </span>
                  <span id={toggle + '-note'} className="block text-xs text-ink-muted">
                    {t.rungNotes[kind]}
                  </span>
                </span>
              </label>
              <div className="flex items-center gap-2 pl-6.5 @2xl:pl-0">
                <Input
                  id={field}
                  className="w-20"
                  inputMode="numeric"
                  autoComplete="off"
                  disabled={!on}
                  aria-label={t.percentLabel(costs[kind])}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? field + '-error' : undefined}
                  value={values[field]}
                  onChange={(e) => onEdit(field, e.target.value)}
                />
                <span className="whitespace-nowrap text-ink-muted">{t.percentUnit}</span>
              </div>
              <p className="pl-6.5 text-sm tabular-nums @2xl:pl-0 @2xl:text-end">
                {!on ? (
                  <span className="text-ink-muted">{costs.disabled}</span>
                ) : error || Number.isNaN(amount) ? (
                  '—'
                ) : (
                  <>
                    <span className="font-medium">{usd(amount)}</span>
                    <span className="block text-xs text-ink-muted">{when(amount)}</span>
                  </>
                )}
              </p>
              {error && (
                <p id={field + '-error'} role="alert" className="pl-6.5 text-xs @2xl:col-span-3">
                  <Bad>{error}</Bad>
                </p>
              )}
            </li>
          )
        })}
      </ol>
    </Panel>
  )
}
