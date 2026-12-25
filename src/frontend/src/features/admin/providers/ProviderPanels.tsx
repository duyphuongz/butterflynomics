import { KeyRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Bad, Chip } from '@/components/common/Feedback'
import { Field } from '@/components/common/Field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { parts, tasks } from '@/utils/providerConfig'
import type { Edits } from './draft'
import { History } from '@/components/common/History'
import { ShareBars } from '@/components/common/Metrics'
import { Panel } from '@/components/common/Panel'
import { useAdminContent } from '@/features/admin/content'
import { adminDate, duration } from '@/features/admin/format'
import { useLanguage } from '@/hooks/useLanguage'
import type { ProviderConfig, ProviderDetail } from '@/types/provider.types'
import { groupedNumber } from '@/utils/groupedNumber'
import { useProviderCopy } from './content'
import { envNames, limitsFor, logEntry, mask, modelText } from './fields'

type Props = { provider: ProviderDetail }

type FormProps = Props & {
  values: Edits
  errors: Edits
  onEdit: (field: string, value: string) => void
}
function TaskModels({ provider, values, errors, onEdit }: FormProps) {
  const t = useProviderCopy()
  const lang = useLanguage()
  const models = provider.config.tasks
  if (!models) return null
  return (
    <Panel title={t.tasks} note={t.taskNote}>
      <div
        aria-hidden
        className="hidden grid-cols-[1.1fr_1.2fr_1.2fr_7rem] gap-3 px-4 pt-3 text-xs text-ink-muted @2xl:grid"
      >
        <span>{t.task}</span>
        {parts.map((key) => (
          <span key={key}>{t[key]}</span>
        ))}
      </div>
      <ul className="divide-y">
        {tasks.map((task) => (
          <li
            key={task}
            className="grid items-center gap-3 p-4 @2xl:grid-cols-[1.1fr_1.2fr_1.2fr_7rem]"
          >
            <div>
              <p className="font-medium">{t.taskNames[task]}</p>
              <p className="text-xs text-ink-muted">{t.taskNotes[task]}</p>
            </div>
            {parts.map((part) => {
              const field = 'tasks.' + task + '.' + part
              const error = errors[field]
              const props = {
                id: field,
                'aria-invalid': !!error,
                'aria-describedby': error ? field + '-error' : undefined,
                'aria-label':
                  t.taskNames[task] +
                  ': ' +
                  t[part] +
                  (part === 'maxOutputTokens' ? ' (' + t.token + ')' : ''),
              }
              const options =
                part === 'backupModel'
                  ? ['', ...provider.models.filter((m) => m !== values['tasks.' + task + '.model'])]
                  : provider.models
              return (
                <div key={part} className="grid min-w-0 gap-1 [overflow-wrap:anywhere]">
                  <span aria-hidden className="text-xs text-ink-muted @2xl:hidden">
                    {t[part]}
                  </span>
                  {part === 'maxOutputTokens' ? (
                    <div className="flex items-center gap-1.5">
                      <Input
                        {...props}
                        inputMode="numeric"
                        value={values[field]}
                        onChange={(e) => onEdit(field, e.target.value)}
                      />
                      <span className="shrink-0 text-xs whitespace-nowrap text-ink-muted">
                        {t.token}
                      </span>
                    </div>
                  ) : (
                    <Select
                      value={values[field] || '__none'}
                      onValueChange={(v) => onEdit(field, v === '__none' ? '' : v)}
                    >
                      <SelectTrigger {...props} className="w-full min-w-0">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent position="popper">
                        {options.map((model) => (
                          <SelectItem key={model} value={model || '__none'}>
                            {modelText(model, t, lang)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  {error && (
                    <p role="alert" className="text-xs" id={field + '-error'}>
                      <Bad>{error}</Bad>
                    </p>
                  )}
                </div>
              )
            })}
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function Limits({ provider, values, errors, onEdit }: FormProps) {
  const t = useProviderCopy()
  return (
    <Panel title={t.limits} note={t.limitNote}>
      <div className="grid gap-x-6 gap-y-5 p-4 @md:grid-cols-2 @3xl:grid-cols-3">
        {limitsFor(provider, t).map((f) => (
          <Field
            key={f.field}
            id={f.field}
            label={f.label}
            help={errors[f.field] ? undefined : f.help}
            error={errors[f.field]}
          >
            {(props) => (
              <div className="flex items-center gap-2">
                <Input
                  {...props}
                  className="w-28"
                  inputMode="numeric"
                  value={values[f.field]}
                  onChange={(e) => onEdit(f.field, e.target.value)}
                />
                <span className="text-ink-muted">{f.unit(Number(values[f.field]))}</span>
              </div>
            )}
          </Field>
        ))}
      </div>
    </Panel>
  )
}

function ApiKey({ provider: p, onKey }: Props & { onKey: () => void }) {
  const t = useProviderCopy()
  const lang = useLanguage()
  const key = p.key
  return (
    <Panel
      title={t.apiKey}
      action={
        p.keyRequired && (
          <Button variant="outline" size="sm" onClick={onKey}>
            <KeyRound aria-hidden />
            {t.replaceKey}
          </Button>
        )
      }
    >
      {!p.keyRequired ? (
        <p className="p-4 text-ink-muted">{t.sec}</p>
      ) : (
        <dl className="grid gap-3 p-4 [overflow-wrap:anywhere]">
          <div>
            <dt className="text-xs text-ink-muted">{t.current}</dt>
            <dd className={key ? 'font-mono font-medium' : ''}>
              {key ? mask(key.last4) : t.noKey}
            </dd>
          </div>
          {key && (
            <>
              <div>
                <dt className="text-xs text-ink-muted">{t.source}</dt>
                <dd className="font-medium">
                  {key.source === 'ENV' ? (
                    <>
                      {t.env} <Chip>{envNames[p.id]}</Chip>
                    </>
                  ) : (
                    t.stored
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">{t.setAt}</dt>
                <dd className="font-medium">
                  {key.setAt ? adminDate(key.setAt, lang, true) : '—'}
                </dd>
              </div>
            </>
          )}
          <div>
            <dt className="text-xs text-ink-muted">{t.host}</dt>
            <dd className="font-medium">{p.host ?? t.notChosen}</dd>
          </div>
        </dl>
      )}
    </Panel>
  )
}

function Usage({ provider: p }: Props) {
  const lang = useLanguage()
  const t = useProviderCopy()
  const admin = useAdminContent()
  return (
    <Panel title={t.usage}>
      <ShareBars
        label={t.daily}
        rows={[
          {
            label: t.today,
            value: Math.min(100, (100 * p.callsToday) / p.perDay),
            text: groupedNumber(p.callsToday, lang) + '/' + groupedNumber(p.perDay, lang),
          },
        ]}
      />
      <dl className="grid grid-cols-3 gap-3 border-t p-4">
        {[
          [t.week, t.calls(p.week.calls)],
          [admin.errors, String(p.week.failed)],
          [t.median, duration(p.week.medianMs, admin.seconds)],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-ink-muted">{label}</dt>
            <dd className="font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  )
}

export function ProviderPanels({
  onRestore,
  onKey,
  ...form
}: FormProps & { onKey: () => void; onRestore: (config: ProviderConfig) => void }) {
  const { provider } = form
  const t = useProviderCopy()
  const lang = useLanguage()
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
      <div className="grid min-w-0 gap-4">
        <TaskModels {...form} />
        <Limits {...form} />
      </div>
      <div className="grid min-w-0 gap-4">
        <ApiKey provider={provider} onKey={onKey} />
        <Usage provider={provider} />
        <History
          version={provider.version}
          onRestore={(entry) => {
            if (entry.before) onRestore(entry.before)
          }}
          list={provider.history.map((h) => logEntry(h, t, lang))}
        />
      </div>
    </div>
  )
}
