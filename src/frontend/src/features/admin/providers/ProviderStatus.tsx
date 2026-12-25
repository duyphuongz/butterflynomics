import { CircleCheck, CirclePause, CircleHelp } from 'lucide-react'
import { Bad } from '@/components/common/Feedback'
import type { ProviderSummary } from '@/types/provider.types'
import { useLanguage } from '@/hooks/useLanguage'
import { useProviderCopy } from './content'
import { stamp } from './fields'

export function ProviderStatus({
  provider: { status, pausedUntil },
}: {
  provider: ProviderSummary
}) {
  const t = useProviderCopy()
  const lang = useLanguage()
  if (status === 'ERROR') return <Bad>{t.status.ERROR}</Bad>
  const Icon = status === 'RUNNING' ? CircleCheck : status === 'PAUSED' ? CirclePause : CircleHelp
  return (
    <span className="inline-flex items-center gap-1 align-bottom font-medium">
      <Icon
        aria-hidden
        className={
          'size-3.5 shrink-0 ' + (status === 'RUNNING' ? 'text-primary dark:text-positive' : '')
        }
      />
      <span>
        <span className="whitespace-nowrap">{t.status[status]}</span>
        {status === 'PAUSED' &&
          ' ' + (pausedUntil ? t.until(stamp(pausedUntil, lang)) : t.indefinite)}
      </span>
    </span>
  )
}
