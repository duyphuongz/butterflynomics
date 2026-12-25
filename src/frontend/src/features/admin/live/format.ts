import type { LiveRun } from '@/types/live.types'

/** p95 thời gian tạo báo cáo (spec 017 mục 2). Quá mốc này thì ghi "Lâu hơn thường lệ". */
export const SLOW_MS = 88_000

export const money = (value: number) => `$${value.toFixed(3)}`
export const clock = (ms: number) =>
  `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`

export type LiveAction = 'stop' | 'move-first' | 'use-backup'
export const actionPath = (run: LiveRun, action: LiveAction) =>
  `live/${encodeURIComponent(run.id)}/${action}`
