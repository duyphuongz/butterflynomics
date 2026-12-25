import { useId, type ReactNode, type Ref } from 'react'
import { RotateCcw } from 'lucide-react'
import { Bad } from '@/components/common/Feedback'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import { useScenarioContent } from '@/features/workspace/scenarioContent'
import type { ScenarioOptions } from '@/types/scenario.types'
import { readMagnitude, type Choice, type MagnitudeError } from './choice'

type Props = {
  options: ScenarioOptions
  choice: Choice
  error?: MagnitudeError
  adjusted: boolean
  /** Ngôn ngữ của tên đối tượng và ngành (ngôn ngữ của báo cáo). */
  language: string
  headingRef: Ref<HTMLHeadingElement>
  onChange: (patch: Partial<Choice>) => void
  onReset: () => void
}

export function ScenarioControls(props: Props) {
  const { options, choice, adjusted, language, headingRef, onChange, onReset } = props
  const copy = useScenarioContent()
  const id = useId()
  const { targets, industries } = options
  /** Giữ thứ tự của danh sách gốc khi bật tắt một ô. */
  const toggle = (list: { id: string }[], selected: string[], key: string, on: boolean) =>
    list.map((item) => item.id).filter((x) => (x === key ? on : selected.includes(x)))
  const lastTarget = choice.targets.length === 1

  return (
    <Card className="shrink-0 py-5 [overflow-wrap:anywhere]">
      <CardContent className="space-y-6">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="font-heading text-lg font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-ring"
        >
          {copy.controls}
        </h2>
        <Magnitude {...props} />
        {targets.length >= 2 && (
          <Group legend={copy.targets}>
            {targets.map((target) => {
              const checked = choice.targets.includes(target.id)
              const locked = checked && lastTarget
              return (
                <Option
                  key={target.id}
                  label={target.name}
                  language={language}
                  checked={checked}
                  aria-disabled={locked || undefined}
                  aria-describedby={locked ? `${id}-last` : undefined}
                  onCheckedChange={(on) => {
                    if (!locked)
                      onChange({
                        targets: toggle(targets, choice.targets, target.id, on === true),
                      })
                  }}
                />
              )
            })}
            {lastTarget && (
              <p id={`${id}-last`} className="text-xs text-ink-muted">
                {copy.lastTarget}
              </p>
            )}
          </Group>
        )}
        {targets.length === 1 && (
          <div className="space-y-1">
            <h3 className="font-medium">{copy.targets}</h3>
            <p className="text-ink-muted">
              {copy.singleTarget} <span lang={language}>{targets[0].name}</span>
            </p>
          </div>
        )}
        {industries.length > 0 && (
          <Group legend={copy.industries}>
            {industries.map((industry) => (
              <Option
                key={industry.id}
                label={industry.name}
                language={language}
                checked={choice.exempt.includes(industry.id)}
                onCheckedChange={(on) =>
                  onChange({
                    exempt: toggle(industries, choice.exempt, industry.id, on === true),
                  })
                }
              />
            ))}
          </Group>
        )}
        <Button type="button" variant="outline" disabled={!adjusted} onClick={onReset}>
          <RotateCcw aria-hidden />
          {copy.reset}
        </Button>
      </CardContent>
    </Card>
  )
}

function Magnitude({ options, choice, error, onChange }: Props) {
  const copy = useScenarioContent()
  const id = useId()
  const range = options.magnitude
  if (!range)
    return (
      <div className="space-y-1">
        <h3 className="font-medium">{copy.magnitude}</h3>
        <p className="text-ink-muted">{copy.noMagnitude}</p>
      </div>
    )
  const unit = copy.units[range.unit]
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block font-medium">
        {copy.magnitude}
      </label>
      <div className="flex items-center gap-3">
        <Slider
          className="min-w-0 flex-1"
          min={range.min}
          max={range.max}
          step={range.step}
          value={[choice.level]}
          onValueChange={([level]) => onChange({ text: String(level), level })}
          thumbProps={{
            'aria-label': copy.magnitude,
            'aria-valuetext': `${choice.level}${unit}`,
          }}
        />
        <Input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          className="w-20 shrink-0 text-right tabular-nums"
          value={choice.text}
          aria-invalid={error ? true : undefined}
          aria-describedby={[`${id}-base`, error && `${id}-error`].filter(Boolean).join(' ')}
          onChange={(event) => {
            const text = event.target.value
            const read = readMagnitude(text, range)
            onChange('value' in read ? { text, level: read.value } : { text })
          }}
        />
        <span className="shrink-0 text-ink-muted">{unit.trim()}</span>
      </div>
      <p id={`${id}-base`} className="text-ink-muted">
        {copy.base(`${range.base}${unit}`)}
      </p>
      {error && (
        <p id={`${id}-error`} role="alert">
          <Bad>
            {error === 'range' ? copy.errors.range(range.min, range.max) : copy.errors[error]}
          </Bad>
        </p>
      )}
      <p className="text-xs leading-relaxed text-ink-muted">{copy.magnitudeHint}</p>
    </div>
  )
}

function Group({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 font-medium">{legend}</legend>
      {children}
    </fieldset>
  )
}

function Option({
  label,
  language,
  ...props
}: React.ComponentProps<typeof Checkbox> & { label: string; language: string }) {
  const id = useId()
  return (
    <div className="flex items-start gap-2.5">
      <Checkbox id={id} className="mt-0.5" {...props} />
      <label htmlFor={id} lang={language} className="min-w-0 flex-1">
        {label}
      </label>
    </div>
  )
}
