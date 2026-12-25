import { FlaskConical, LoaderCircle } from 'lucide-react'
import { Bad } from '@/components/common/Feedback'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { useSiteContent } from '@/config/siteContent'
import { AdminLink } from '@/features/admin/components/AdminLink'
import { usd } from '@/features/admin/format'
import { useLanguage } from '@/hooks/useLanguage'
import type { Guide, GuideTask, GuideUsage } from '@/types/guide.types'
import { useGuideContent } from './content'
import { guideSamples, TEXT_MAX } from './tasks'
import { TestResults } from './TestResults'
import { TEST_IDS, type GuideTest, type TestSample } from './useGuideTest'

export function TestPanel({
  task,
  test,
  guide,
  usage,
  stale,
  over,
}: {
  task: GuideTask
  test: GuideTest
  guide: Guide
  usage: GuideUsage
  /** Đã sửa tiếp sau lần thử đang hiện. */
  stale: boolean
  /** Có ô quá giới hạn ký tự. */
  over: boolean
}) {
  const t = useGuideContent()
  const language = useLanguage()
  const { retry } = useSiteContent()
  const { sample, text, textError, busy, error, run } = test
  const max = TEXT_MAX.toLocaleString(language)
  const price = usage.testCostUsd
  const describe = [TEST_IDS.text + '-help', textError && TEST_IDS.text + '-error']
    .filter(Boolean)
    .join(' ')
  return (
    <Panel title={t.test.title} note={t.test.note} id="guide-test">
      <div className="flex flex-wrap items-end gap-2 p-4">
        <div className="flex min-w-0 flex-1 basis-44 flex-col gap-1.5">
          <label htmlFor="guide-test-sample" className="font-medium">
            {t.test.sample}
          </label>
          <Select value={sample} onValueChange={(value) => test.setSample(value as TestSample)}>
            <SelectTrigger id="guide-test-sample" className="w-full min-w-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              {guideSamples.map((id) => (
                <SelectItem key={id} value={id}>
                  {t.test.samples[id]}
                </SelectItem>
              ))}
              <SelectItem value="own">{t.test.own}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button type="button" disabled={busy || over} onClick={() => test.start(guide)}>
          {busy ? (
            <LoaderCircle aria-hidden className="motion-safe:animate-spin" />
          ) : (
            <FlaskConical aria-hidden />
          )}
          {t.test.run}
        </Button>
      </div>
      {sample === 'own' && (
        <div className="flex flex-col gap-1.5 px-4 pb-4">
          <label htmlFor={TEST_IDS.text} className="font-medium">
            {t.test.text}
          </label>
          <Textarea
            id={TEST_IDS.text}
            rows={5}
            className="workspace-scroll max-h-72"
            value={text}
            aria-invalid={textError ? true : undefined}
            aria-describedby={describe}
            onChange={(event) => test.setText(event.target.value)}
          />
          <p id={TEST_IDS.text + '-help'} className="text-xs text-ink-muted tabular-nums">
            {t.test.textHelp(text.length, max)}
          </p>
          {textError && (
            <p id={TEST_IDS.text + '-error'} role="alert" className="text-xs">
              <Bad>{textError === 'long' ? t.test.textLong(max) : t.test.textShort}</Bad>
            </p>
          )}
        </div>
      )}
      {over && (
        <p className="border-t px-4 py-3">
          <Bad>{t.test.overLimit}</Bad>
        </p>
      )}
      {/* Vùng thông báo luôn có sẵn để trình đọc màn hình đọc khi trạng thái đổi. */}
      <p role="status" className="sr-only">
        {busy ? t.test.running : run && !error ? t.test.done : ''}
      </p>
      <div role="status" className="empty:hidden">
        {run && stale && !busy && (
          <p className="border-t px-4 py-3">
            <Bad>{t.test.stale}</Bad> {t.test.staleRest}
          </p>
        )}
      </div>
      {error && !busy && (
        <div
          id={TEST_IDS.error}
          role="alert"
          tabIndex={-1}
          className="flex scroll-mt-4 flex-col items-start gap-2 border-t px-4 py-3 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        >
          {error === 'paused' ? (
            <>
              <Bad>{t.test.paused}</Bad>
              <AdminLink page="adminBudget">{t.test.budgetLink}</AdminLink>
            </>
          ) : (
            <>
              <Bad>{t.test[error]}</Bad>
              <p className="text-ink-muted">{t.test.kept}</p>
              <Button type="button" size="sm" variant="outline" onClick={() => test.start(guide)}>
                {retry}
              </Button>
            </>
          )}
        </div>
      )}
      {busy ? (
        <div aria-busy="true" className="flex flex-col gap-2 border-t p-4">
          <p className="text-ink-muted">{t.test.running}</p>
          <Skeleton className="h-28 bg-foreground/10" />
        </div>
      ) : run ? (
        <TestResults task={task} run={run} />
      ) : (
        <p className="border-t px-4 py-3 text-ink-muted">
          {price === null
            ? t.test.costUnknown
            : t.test.cost(price < 0.01 ? t.test.belowCent : usd(price))}
        </p>
      )}
    </Panel>
  )
}
