import type { LiveEvent, LiveRun } from '@/types/live.types'
import type { Act } from './liveStore'

// Chỉ các tham số không chứa nội dung đầu vào được phép vào response bài người dùng.
const userParams = new Set([
  'found',
  'count',
  'linked',
  'total',
  'iterations',
  'nodes',
  'evidence',
  'part',
  'parts',
  'claims',
  'cited',
  'speculative',
  'dropped',
  'attempt',
  'waitSeconds',
])

export function liveEvents(acts: Act[], elapsedMs: number, origin: LiveRun['origin']): LiveEvent[] {
  return acts
    .filter((act) => act.t * 1000 <= elapsedMs)
    .map((act, index) => ({
      seq: index + 1,
      atMs: Math.round(act.t * 1000),
      step: act.step,
      actor: act.actor,
      code: act.code,
      params:
        origin === 'USER'
          ? Object.fromEntries(
              Object.entries(act.params).filter(
                ([key, value]) => userParams.has(key) && typeof value === 'number',
              ),
            )
          : { ...act.params },
      model: act.model ?? null,
      tokens: act.tokens ?? null,
      costUsd: act.mills == null ? null : act.mills / 1000,
      failed: act.failed ?? false,
    }))
}
