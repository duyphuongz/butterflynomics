import { useRef, useState } from 'react'
import { useScenarioContent } from '@/features/workspace/scenarioContent'
import type { AnalysisReport } from '@/types/analysis.types'
import type { ScenarioOptions } from '@/types/scenario.types'
import { originalChoice, readChoice, type Choice } from './choice'
import { ScenarioControls } from './ScenarioControls'
import { ScenarioResults } from './ScenarioResults'
import { useScenario } from './useScenario'

/** Phần chỉnh và phần kết quả, khi đã có đủ báo cáo và tham số. */
export function ScenarioWorkbench({
  id,
  report,
  options,
}: {
  id: string
  report: AnalysisReport
  options: ScenarioOptions
}) {
  const copy = useScenarioContent()
  const { adverse, beneficial } = report.ranking!
  const scenario = useScenario(
    id,
    [...adverse, ...beneficial].map((row) => row.id),
  )
  const [choice, setChoice] = useState(() => originalChoice(options))
  const { error, adjusted, request } = readChoice(choice, options)
  const controls = useRef<HTMLHeadingElement>(null)
  const results = useRef<HTMLHeadingElement>(null)

  function change(patch: Partial<Choice>) {
    const next = { ...choice, ...patch }
    setChoice(next)
    const read = readChoice(next, options)
    if (read.error) scenario.hold()
    else if (read.request) scenario.run(read.request)
    else scenario.showOriginal()
  }

  function reset() {
    setChoice(originalChoice(options))
    scenario.showOriginal()
    // Nút vừa bấm bị khóa: đưa focus về đầu phần chỉnh.
    controls.current?.focus()
  }

  const failed = scenario.phase === 'failed'
  return (
    <div className="mx-auto grid w-full max-w-[90rem] shrink-0 items-start gap-4 xl:grid-cols-[20rem_minmax(0,1fr)]">
      <ScenarioControls
        options={options}
        choice={choice}
        error={error}
        adjusted={adjusted}
        language={report.language}
        headingRef={controls}
        onChange={change}
        onReset={reset}
      />
      <ScenarioResults
        report={report}
        scores={scenario.scores}
        computing={scenario.phase === 'computing'}
        status={
          error ? copy.invalid : failed ? copy.failed : adjusted ? copy.updated : copy.original
        }
        headingRef={results}
        failure={
          failed
            ? {
                error: scenario.error,
                retry: () => {
                  results.current?.focus()
                  if (request) scenario.run(request, 0)
                },
              }
            : undefined
        }
      />
    </div>
  )
}
