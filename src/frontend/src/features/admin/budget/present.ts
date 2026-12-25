// Đổi số liệu ngân sách thành chữ: thay đổi, lịch sử, mục "Cần biết trước".
import { adminDate, usd } from '@/features/admin/format'
import { stamp } from '@/features/admin/providers/fields'
import type { Language } from '@/hooks/useLanguage'
import type { AdminCosts, BudgetConfig } from '@/types/admin.types'
import type { BudgetChange, BudgetHistoryEntry } from '@/types/budget.types'
import { localTime } from '@/utils/workspaceTime'
import { isAmount, limitOf, reached, rungAmount, rungHit, type RungKind } from './config'
import type { BudgetCopy } from './content'

type RungNames = Record<RungKind, string>
export type Usage = Pick<AdminCosts, 'asOf' | 'days' | 'spentUsd' | 'todayUsd' | 'perAnalysisUsd'>

/** Ngày tốn nhất trong tháng; null khi chưa tốn gì. */
export function peakDay(days: Usage['days']) {
  const peak = days.reduce<Usage['days'][number] | null>(
    (best, day) => (!best || day.costUsd > best.costUsd ? day : best),
    null,
  )
  return peak && peak.costUsd > 0 ? peak : null
}

/** "25/12" theo lịch UTC của bộ số. */
export const shortDay = (day: number, month: number) => `${day}/${month}`

export function changeText(
  { field, from, to }: BudgetChange,
  t: BudgetCopy,
  names: RungNames,
  month: number,
) {
  const [, kind, part] = field.split('.') as [string, RungKind?, string?]
  const label = kind
    ? part === 'percent'
      ? t.threshold(names[kind])
      : names[kind]
    : t.fields[field as keyof BudgetCopy['fields']](month)
  const show = (value: BudgetChange['from']) => {
    if (value === null) return '—'
    if (typeof value === 'boolean') return value ? t.on : t.off
    if (kind) return value + '%'
    return isAmount(field) ? usd(value) : value + ' ' + t.items(value)
  }
  return { label, from: show(from), to: show(to) }
}

export function historyEntry(
  h: BudgetHistoryEntry,
  t: BudgetCopy,
  names: RungNames,
  language: Language,
) {
  // Ô "cộng thêm" của một phiên bản thuộc tháng lúc nó được lưu.
  const month = new Date(h.at).getUTCMonth() + 1
  return {
    id: h.id,
    title: h.kind === 'CONFIG' ? t.version(h.version) : t.kinds[h.kind],
    at: stamp(h.at, language),
    before: h.before,
    changes: h.kind === 'CONFIG' ? h.changes.map((c) => changeText(c, t, names, month)) : undefined,
  }
}

/** Mục "Cần biết trước" của spec 016 mục 3.2, tính từ số đã tốn thật. */
export function effects(
  from: BudgetConfig | null,
  to: BudgetConfig,
  usage: Usage,
  autoPaused: boolean,
  t: BudgetCopy,
  names: RungNames,
  language: Language,
) {
  const notes: string[] = []
  const { spentUsd, todayUsd } = usage
  const spent = usd(spentUsd)
  // Giờ địa phương lúc ngày UTC kế tiếp bắt đầu.
  const reset = new Date(usage.asOf)
  reset.setUTCHours(24, 0, 0, 0)
  const resetTime = localTime(reset.toISOString())

  for (const rung of to.rungs) {
    const was = !!from && rungHit(from, rung.kind, spentUsd)
    const will = rungHit(to, rung.kind, spentUsd)
    const amount = usd(rungAmount(to, rung.percent))
    if (will && !was) notes.push(t.hitNote(spent, names[rung.kind], amount, t.does[rung.kind]))
    if (was && !will) {
      const released = rung.enabled
        ? t.releasedRaised(spent, names[rung.kind], amount)
        : t.releasedOff(spent, names[rung.kind])
      notes.push(
        rung.kind === 'STOP_AUTO' && autoPaused ? released + ' ' + t.stillPaused : released,
      )
    }
  }

  const enabled = (config: BudgetConfig) =>
    config.rungs.some((r) => r.kind === 'STOP_ALL' && r.enabled)
  if (!enabled(to) && (!from || enabled(from)))
    notes.push(t.noStop(usd(limitOf(to)), usd(to.dailyUsd)))

  if (from?.dailyUsd !== to.dailyUsd) {
    const peak = peakDay(usage.days)
    if (reached(todayUsd, to.dailyUsd))
      notes.push(t.dailyHit(usd(todayUsd), usd(to.dailyUsd), resetTime))
    else {
      if (from && reached(todayUsd, from.dailyUsd) && !rungHit(to, 'STOP_ALL', spentUsd))
        notes.push(t.dailyReleased(usd(to.dailyUsd), usd(todayUsd)))
      if (peak && to.dailyUsd < peak.costUsd)
        notes.push(
          t.dailyBelowPeak(usd(to.dailyUsd), usd(peak.costUsd), adminDate(peak.date, language)),
        )
    }
  }

  if (from?.autoAnalysesPerDay !== to.autoAnalysesPerDay && usage.perAnalysisUsd !== null)
    notes.push(
      t.autoCost(to.autoAnalysesPerDay, usd(to.autoAnalysesPerDay * usage.perAnalysisUsd * 30)),
    )
  if (from && from.userAnalysesPerDay !== to.userAnalysesPerDay) notes.push(t.quotaLater(resetTime))
  return notes
}
