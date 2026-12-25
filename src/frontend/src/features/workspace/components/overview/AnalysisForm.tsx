import { useId, useState } from 'react'
import { ArrowUp, FileText, Gauge, Link2, LoaderCircle, Newspaper } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Kbd } from '@/components/ui/kbd'
import { Skeleton } from '@/components/ui/skeleton'
import { ROUTES } from '@/config/appConfig'
import { quotaState } from '@/features/billing/quota'
import { getBilling } from '@/features/billing/services/billingApi'
import { usePlansContent } from '@/features/billing/components/plans/content'
import { useResource } from '@/hooks/useResource'
import { useOverviewContent } from '@/features/workspace/content'
import { localTime, shortDate } from '@/utils/workspaceTime'
import { ReadError } from '@/components/common/ReadError'
import { type SubmissionProps, useSubmitAnalysis } from './useSubmitAnalysis'

function Quota({ quota }: Pick<SubmissionProps, 'quota'>) {
  const copy = useOverviewContent()
  const plans = usePlansContent()
  const billing = useResource(getBilling)
  const { data } = quota
  const state = data && quotaState(data)
  function label({ left, dayLimit, reason, availableAt }: NonNullable<typeof state>) {
    if (reason === 'CLOSED') return plans.closedTitle
    if (reason === 'CYCLE') return copy.exhaustedCycle(shortDate(availableAt.slice(0, 10)))
    if (reason === 'SELF') return copy.exhaustedSelf(localTime(availableAt))
    if (reason === 'DAY') return copy.exhausted(localTime(availableAt))
    return copy.quota(left, dayLimit)
  }
  return (
    <div className="flex flex-wrap items-center gap-2" aria-live="polite">
      {quota.status === 'loading' && <Skeleton className="h-4 w-36 bg-foreground/10" />}
      {quota.error !== undefined && <ReadError {...quota} />}
      {state && (
        <Link
          to={ROUTES.billing}
          className={`workspace-status flex items-center gap-1.5 rounded-full bg-muted px-2 py-2 text-xs font-medium tabular-nums shadow-xs underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring sm:px-3 ${state.left === 0 ? 'dark:text-negative' : 'dark:text-positive'}`}
        >
          <Gauge className="size-4 shrink-0" aria-hidden />
          {label(state)}
        </Link>
      )}
      {state?.left === 0 && billing.data && billing.data.plan !== 'PRO' && <Link className="text-(--link) underline dark:text-chart-3" to={ROUTES.billingPlans}>{plans.seePlans}</Link>}
    </div>
  )
}

export function AnalysisForm(props: SubmissionProps) {
  const copy = useOverviewContent()
  const { submit, disabled, sending, message, clearIssue } = useSubmitAnalysis(props)
  const [value, setValue] = useState('')
  const errorId = useId()
  const titleId = useId()
  const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? copy.macShortcut : copy.shortcut
  const trimmed = value.trim()
  const link = /^https?:\/\/\S+$/.test(trimmed)
  const locked = disabled || !trimmed
  async function send() {
    if (locked) return
    if (await submit(link ? { type: 'URL', url: trimmed } : { type: 'TEXT', text: trimmed })) {
      setValue('')
    }
  }
  return (
    <section
      aria-labelledby={titleId}
      className="min-w-0 rounded-[1.75rem] bg-foreground/5 p-2 text-sm dark:bg-muted/70 lg:col-span-2"
    >
      <div className="flex flex-wrap items-center gap-2 px-1 pt-1 pb-2.5 lg:pt-0.5 lg:pb-2">
        <h2
          id={titleId}
          className="flex items-center gap-1.5 rounded-full bg-muted py-1 pr-2 pl-1 text-xs font-medium shadow-xs sm:gap-2 sm:pr-3 sm:text-sm"
        >
          <span className="grid size-6 place-items-center rounded-full bg-primary/10 text-(--link) dark:text-chart-4">
            <Newspaper className="size-3.5" aria-hidden />
          </span>
          {copy.compose}
        </h2>
        <Quota quota={props.quota} />
      </div>
      <form
        className="flex flex-col gap-3 rounded-[1.25rem] bg-muted p-2.5 shadow-sm focus-within:ring-2 focus-within:ring-ring/70 has-[textarea[aria-invalid=true]]:ring-2 has-[textarea[aria-invalid=true]]:ring-destructive lg:gap-1.5 dark:bg-card"
        onSubmit={(event) => {
          event.preventDefault()
          void send()
        }}
      >
        <textarea
          rows={2}
          aria-label={copy.compose}
          aria-keyshortcuts="Control+Enter Meta+Enter"
          className="field-sizing-content max-h-[calc(8lh+0.5rem)] min-h-[calc(2lh+0.5rem)] w-full min-w-0 resize-none bg-transparent px-2.5 pt-2 text-base leading-6 placeholder:text-ink-muted focus:outline-none lg:leading-5"
          placeholder={copy.placeholder}
          readOnly={sending}
          value={value}
          aria-invalid={!!message}
          aria-describedby={message ? errorId : undefined}
          onChange={(event) => {
            setValue(event.target.value)
            clearIssue()
          }}
          onKeyDown={(event) => {
            if (
              event.key === 'Enter' &&
              (event.ctrlKey || event.metaKey) &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault()
              if (!event.repeat) event.currentTarget.form?.requestSubmit()
            }
          }}
        />
        {message && (
          <p id={errorId} role="alert" className="px-2.5 text-sm text-destructive">
            {message}
          </p>
        )}
        <div className="flex items-center gap-3 pl-2.5">
          <span className="mr-auto flex items-center gap-2 text-xs font-medium text-ink-muted sm:text-sm">
            {trimmed && !link ? (
              <FileText className="size-4 shrink-0" aria-hidden />
            ) : (
              <Link2 className="size-4 shrink-0" aria-hidden />
            )}
            {trimmed ? (link ? copy.link : copy.text(trimmed.length)) : copy.autoDetect}
          </span>
          <Kbd className="hidden bg-transparent text-ink-muted sm:inline-flex">{shortcut}</Kbd>
          <Button
            type="submit"
            size="icon-lg"
            aria-label={copy.submit}
            title={copy.submit}
            className="size-11 rounded-2xl disabled:bg-foreground disabled:text-background disabled:opacity-85 lg:size-10"
            disabled={locked}
            aria-busy={sending}
          >
            {sending ? (
              <LoaderCircle className="size-5 animate-spin" aria-hidden />
            ) : (
              <ArrowUp className="size-5" strokeWidth={2.5} aria-hidden />
            )}
          </Button>
        </div>
      </form>
    </section>
  )
}
