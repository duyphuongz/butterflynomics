import { useEffect, useRef, useState } from 'react'
import { postScenario } from '@/features/workspace/services/scenarioApi'
import type { ScenarioRequest } from '@/types/scenario.types'

export const DEBOUNCE_MS = 300

type State = {
  /** null: bảng đang hiện bản gốc. */
  scores: Map<string, number> | null
  phase: 'idle' | 'computing' | 'failed'
  error?: unknown
}

/**
 * Tính lại theo giả định. Mỗi lần gọi một hàm ở đây thì mọi lần gọi trước hết hiệu lực:
 * phản hồi về muộn hay sai thứ tự đều bị bỏ. `exposureIds` là mọi đối tượng của báo cáo.
 */
export function useScenario(id: string, exposureIds: string[]) {
  const [state, setState] = useState<State>({ scores: null, phase: 'idle' })
  const latest = useRef(0)
  const timer = useRef(0)

  function cancel() {
    window.clearTimeout(timer.current)
    return ++latest.current
  }
  useEffect(
    () => () => {
      window.clearTimeout(timer.current)
      latest.current++
    },
    [],
  )

  /** Tính lại, giữ bảng cũ trong lúc chờ. */
  function run(request: ScenarioRequest, delay = DEBOUNCE_MS) {
    const mine = cancel()
    setState(({ scores }) => ({ scores, phase: 'computing' }))
    timer.current = window.setTimeout(() => {
      postScenario(id, request)
        .then((result) => {
          const scores = new Map(result.scores.map((item) => [item.exposureId, item.score]))
          // Thiếu đối tượng thì không đoán điểm cho nó.
          if (!exposureIds.every((key) => scores.has(key))) throw new Error('incomplete result')
          if (mine === latest.current) setState({ scores, phase: 'idle' })
        })
        .catch((error: unknown) => {
          if (mine === latest.current)
            setState(({ scores }) => ({ scores, phase: 'failed', error }))
        })
    }, delay)
  }

  /** Về đúng bản gốc, không gọi API. */
  function showOriginal() {
    cancel()
    setState({ scores: null, phase: 'idle' })
  }

  /** Lựa chọn chưa hợp lệ: giữ bảng đang hiện, không gọi API. */
  function hold() {
    cancel()
    setState(({ scores }) => ({ scores, phase: 'idle' }))
  }

  return { ...state, run, showOriginal, hold }
}
