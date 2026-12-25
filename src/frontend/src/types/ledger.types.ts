import type { AnalysisScoring, EventFamily } from '@/types/workspace.types'

export type NotScoredReason =
  'LOCKED_LATE' | 'ANNOUNCED_DATE_MISSING' | 'PRICE_DATA_MISSING' | 'TOO_FEW_COMPANIES'
export type ScoreWindow = { from: number; to: number }
export type HitCount = { hits: number; evaluated: number }
export type LedgerEntry = {
  analysisId: string
  title: string
  family: Exclude<EventFamily, 'OTHER'>
  announcedAt: string | null
  lockedAt: string
  scoring: AnalysisScoring
  baseline: HitCount | null
}
export type LedgerSummary = {
  scoredEvents: number
  pendingEvents: number
  notScoredEvents: number
  system: HitCount
  comparison: { events: number; system: HitCount; baseline: HitCount } | null
  nextScoringAt: string | null
  timeline: { date: string; events: number; system: HitCount; baseline: HitCount }[]
}
export type LedgerPage = { items: LedgerEntry[]; nextCursor: string | null }
