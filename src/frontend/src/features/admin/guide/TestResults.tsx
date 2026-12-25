import type { GuideOutput, GuideTask } from '@/types/guide.types'
import { useGuideContent, type GuideCopy } from './content'
import { taskShape } from './tasks'
import { TEST_IDS, type TestRun } from './useGuideTest'

function scoreFact(t: GuideCopy, { score }: GuideOutput): [string, string] {
  if (score.kind === 'CITATION') return [t.test.cited, score.cited + '/' + score.total]
  if (score.kind === 'SENTENCES') return [t.test.sentences, String(score.total)]
  return score.correct === null
    ? [t.test.filled, score.filled + '/' + score.total]
    : [t.test.correct, score.correct + '/' + score.total]
}

function Output({ title, task, output }: { title: string; task: GuideTask; output: GuideOutput }) {
  const t = useGuideContent()
  const facts = [
    scoreFact(t, output),
    [t.test.time, t.test.seconds(output.seconds)],
    // Kết quả thử rẻ: ba số lẻ để thấy chênh lệch.
    [t.test.price, output.costUsd === null ? '—' : '$' + output.costUsd.toFixed(3)],
  ]
  return (
    <section aria-label={title} className="flex min-w-0 flex-col rounded-lg border">
      <h3 className="border-b px-3 py-2 font-medium">{title}</h3>
      <div className="flex flex-col gap-2 p-3">
        {output.sentences?.map((sentence, i) => (
          <p key={i} lang="vi">
            {sentence}
          </p>
        ))}
        {output.fields && (
          <dl className="grid gap-2">
            {taskShape[task].items.map((key) => (
              <div key={key}>
                <dt className="text-xs text-ink-muted">{t.tasks[task].items[key]}</dt>
                <dd>
                  {output.fields?.[key] ? (
                    <span lang="vi">{output.fields[key]}</span>
                  ) : (
                    t.test.blank
                  )}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <dl className="mt-auto flex flex-wrap gap-x-5 gap-y-2 border-t px-3 py-2">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-ink-muted">{label}</dt>
            <dd className="font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

const content = ({ sentences, fields }: GuideOutput) => JSON.stringify([sentences, fields])

/** Bản đang dùng và bản đang sửa đặt cạnh nhau; khung hẹp thì xếp dọc. */
export function TestResults({ task, run }: { task: GuideTask; run: TestRun }) {
  const t = useGuideContent()
  const { current, draft } = run.result
  return (
    <div
      id={TEST_IDS.results}
      role="group"
      tabIndex={-1}
      aria-label={t.test.results}
      className="flex scroll-mt-4 flex-col gap-3 border-t p-4 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
    >
      {__MOCK_API__ && <p className="text-xs text-ink-muted">{t.test.mock}</p>}
      <p className="text-xs text-ink-muted">
        {t.test.article(run.sample === 'own' ? t.test.ownArticle : t.test.samples[run.sample])}
      </p>
      {content(current) === content(draft) && <p>{t.test.same}</p>}
      <div className="grid gap-3 @sm:grid-cols-2">
        <Output title={t.test.current(current.version)} task={task} output={current} />
        <Output title={t.test.draft} task={task} output={draft} />
      </div>
    </div>
  )
}
