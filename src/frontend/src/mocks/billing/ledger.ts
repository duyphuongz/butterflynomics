/**
 * Sổ lượt của một người dùng: lịch sử mẫu, các bài thật trong kho phân tích và các dòng
 * "mở lại báo cáo cũ". Đây là nguồn số duy nhất: quota, billing, usage và sổ từng lượt đều
 * tính từ `ledgerRows`. Các hàm ở đây không đọc ghi kho; trạng thái gói ở `subscription.ts`.
 */
import type {
  Billing,
  BillingSettings,
  PaymentAttempt,
  Usage,
  UsageEntry,
  UsageOrigin,
  UsageOutcome,
  UsageSplit,
} from '@/types/billing.types'
import type { AnalysisQuota, AnalysisSummary } from '@/types/workspace.types'
import { addDays, daysBetween, isoDate } from './dates'
import { PLANS, plans, priceOfId } from './plans'
import { sampleRows, type LedgerRow, type Scene } from './sample'
import {
  currentCycle,
  cycleDates,
  graceEnd,
  limitPlanId,
  pendingPayment,
  retryDates,
  seedSubscription,
  settle,
  type StoredCycle,
  type Subscription,
} from './subscription'

export type BillingRecord = {
  /** Cờ `bfn.mock.billing` lúc tạo. Đổi cờ thì tạo lại lịch sử mẫu. */
  flag: Scene | null
  scene: Scene
  seededAt: number
  /** Chỉ tính các bài gửi từ lúc này, dùng cho tình huống người dùng mới. */
  since: number
  sample: LedgerRow[]
  reused: LedgerRow[]
  /** Bài bị quản trị viên dừng: mã bài và lúc dừng. */
  stopped: Record<string, string>
  settings: BillingSettings
  /** Gói, kỳ, giao dịch và hóa đơn. */
  sub: Subscription
}

const REFUNDED: (UsageOutcome | null)[] = ['FETCH_FAILED', 'INTERNAL', 'STOPPED']

/** Số lượt một dòng thực sự bị trừ. */
export const chargeOf = (row: Pick<LedgerRow, 'events'>) =>
  row.events.reduce((sum, event) => sum - event.amount, 0)
const charged = (rows: LedgerRow[]) => rows.reduce((sum, row) => sum + chargeOf(row), 0)
const dateOf = (row: LedgerRow) => row.at.slice(0, 10)
const within = (rows: LedgerRow[], from: string, to: string) =>
  rows.filter((row) => dateOf(row) >= from && dateOf(row) <= to)

/* ── Sổ ── */

function analysisRows(
  analyses: AnalysisSummary[],
  stopped: BillingRecord['stopped'],
  hotUrls: Set<string>,
): LedgerRow[] {
  const failedUrls = new Set<string>()
  return analyses
    .toSorted((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((item) => {
      const url = item.source.type === 'URL' ? item.source.url : null
      const origin: UsageOrigin =
        url === null
          ? 'TEXT'
          : failedUrls.has(url)
            ? 'RETRY'
            : hotUrls.has(url)
              ? 'HOT_NEWS'
              : 'URL'
      const stoppedAt = stopped[item.id]
      const outcome: UsageOutcome | null = stoppedAt
        ? 'STOPPED'
        : item.status === 'PROCESSING'
          ? null
          : item.status === 'COMPLETED'
            ? 'COMPLETED'
            : (item.failure ?? 'INTERNAL')
      const events: LedgerRow['events'] = [{ at: item.createdAt, amount: -1 }]
      if (REFUNDED.includes(outcome)) {
        events.push({ at: stoppedAt ?? item.completedAt ?? item.createdAt, amount: 1 })
        if (url !== null) failedUrls.add(url)
      }
      return {
        id: item.id,
        analysisId: item.id,
        at: item.createdAt,
        title: item.title,
        origin,
        family: item.family,
        outcome,
        events,
      }
    })
}

/** Toàn bộ sổ, cũ trước. */
export function ledgerRows(
  record: BillingRecord,
  analyses: AnalysisSummary[],
  hotUrls: Set<string>,
): LedgerRow[] {
  const own = analyses.filter((item) => Date.parse(item.createdAt) >= record.since)
  return [...record.sample, ...analysisRows(own, record.stopped, hotUrls), ...record.reused].sort(
    (a, b) => a.at.localeCompare(b.at),
  )
}

/**
 * Tạo sổ lần đầu, hoặc tạo lại lịch sử mẫu khi cờ tình huống đổi. Cài đặt được giữ.
 * Mỗi lần mở đều áp dụng các việc của gói đã tới hạn.
 */
export function openRecord(
  current: BillingRecord | undefined,
  flag: Scene | null,
  isDemo: boolean,
  analyses: AnalysisSummary[],
  now: number,
  email: string,
): BillingRecord {
  const buyer = {
    kind: 'PERSON' as const,
    name: isDemo ? 'Người dùng demo' : email.split('@')[0],
    email,
    taxId: '',
    address: '',
  }
  if (current && current.flag === flag) {
    // Bản ghi từ trước khi gói được lưu: dựng phần gói, giữ nguyên sổ.
    current.sub ??= seedSubscription(current.scene, current.seededAt, buyer)
    settle(current.sub, now)
    return current
  }
  const scene = flag ?? (isDemo ? 'paid' : 'fresh')
  const record: BillingRecord = {
    flag,
    scene,
    seededAt: now,
    since: flag === 'fresh' ? now : 0,
    sample: [],
    reused: [],
    stopped: current?.stopped ?? {},
    settings: current?.settings ?? {
      notifyNear: true,
      notifyOut: true,
      notifyBefore: true,
      selfLimit: null,
    },
    sub: seedSubscription(scene, now, buyer),
  }
  const today = isoDate(now)
  const own = analysisRows(
    analyses.filter((item) => Date.parse(item.createdAt) >= record.since),
    record.stopped,
    new Set(),
  )
  record.sample = sampleRows(scene, now, charged(within(own, today, today)))
  settle(record.sub, now)
  return record
}

/** Dòng "mở lại báo cáo cũ": không trừ lượt. */
export function reusedRow(item: AnalysisSummary, now: number): LedgerRow {
  return {
    id: `r-${crypto.randomUUID()}`,
    analysisId: item.id,
    at: new Date(now).toISOString(),
    title: item.title,
    origin: 'URL',
    family: item.family,
    outcome: 'REUSED',
    events: [],
  }
}

/* ── Kỳ và hạn mức ── */

const inCycle = (rows: LedgerRow[], { startAt, endAt }: StoredCycle) =>
  rows.filter((row) => row.at >= startAt && row.at < endAt)

/**
 * Lượt được dùng trong kỳ thứ `index`. Lượt chuyển sang suy từ sổ của kỳ liền trước, không lưu
 * thành số: chỉ cộng đúng một lần, và bài của kỳ cũ được hoàn muộn vẫn được tính.
 */
function allowance(sub: Subscription, rows: LedgerRow[], index: number) {
  const cycle = sub.cycles[index]
  const current = index === sub.cycles.length - 1
  const own = current && sub.pastDue ? PLANS.FREE.perCycle : cycle.perCycle
  let carried = 0
  if (cycle.carries) {
    const before = sub.cycles[index - 1]
    const { limit } = allowance(sub, rows, index - 1)
    carried = Math.max(0, limit - charged(inCycle(rows, before)))
  }
  return { limit: own + carried, carried }
}

/** Số lượt còn lại của kỳ hiện tại, để báo giá nâng gói. */
export function cycleLeft(record: BillingRecord, rows: LedgerRow[]) {
  const { sub } = record
  const { limit } = allowance(sub, rows, sub.cycles.length - 1)
  return Math.max(0, limit - charged(inCycle(rows, currentCycle(sub))))
}

/**
 * Các kỳ xem lại được, mới nhất trước: kỳ hiện tại và các kỳ trước còn dòng trong sổ.
 * Hợp đồng gọi kỳ bằng ngày bắt đầu, nên hai kỳ cùng ngày bắt đầu chỉ giữ kỳ mới hơn (Q-18-2).
 */
function listedCycles(sub: Subscription, rows: LedgerRow[]) {
  const seen = new Set<string>()
  return sub.cycles
    .map((cycle, index) => ({ ...cycleDates(cycle), cycle, index }))
    .reverse()
    .filter(({ from, cycle, index }) => {
      const current = index === sub.cycles.length - 1
      if (seen.has(from) || (!current && !rows.some((row) => row.at < cycle.endAt))) return false
      seen.add(from)
      return true
    })
}

export function quotaOfRecord(
  record: BillingRecord,
  rows: LedgerRow[],
  now: number,
): AnalysisQuota {
  const today = isoDate(now)
  const { sub } = record
  const cycle = currentCycle(sub)
  return {
    limit: plans()[limitPlanId(sub)].perDay,
    used: charged(within(rows, today, today)),
    resetsAt: addDays(today, 1) + 'T00:00:00.000Z',
    cycle: {
      limit: allowance(sub, rows, sub.cycles.length - 1).limit,
      used: charged(inCycle(rows, cycle)),
      endsAt: cycle.endAt,
    },
    selfLimit: record.settings.selfLimit,
  }
}

/* ── Gói ── */

export function billingOfRecord(record: BillingRecord, rows: LedgerRow[], now: number): Billing {
  const { sub } = record
  const cycle = currentCycle(sub)
  const { plan } = cycle
  const renewAt = cycle.endAt.slice(0, 10)
  const pending = pendingPayment(sub)
  const retries = sub.pastDue ? retryDates(cycle) : []
  const target = sub.scheduled ?? plan
  const price = priceOfId(target)
  const next: Billing['next'] = sub.pastDue
    ? {
        plan,
        at: retries.find((date) => date > isoDate(now)) ?? graceEnd(cycle),
        amountVnd: priceOfId(plan),
      }
    : price || sub.scheduled
      ? { plan: target, at: renewAt, amountVnd: price }
      : null
  const paid = sub.invoices.filter((item) => ['PAID', 'PARTLY_REFUNDED'].includes(item.status))
  const last = sub.payments.findLast((item) => !['OPEN', 'CANCELLED'].includes(item.status))
  return {
    plan,
    status: pending
      ? 'PENDING'
      : sub.pastDue
        ? 'PAST_DUE'
        : sub.scheduled === 'FREE'
          ? 'ENDING'
          : 'ACTIVE',
    cycle: {
      ...cycleDates(cycle),
      carried: allowance(sub, rows, sub.cycles.length - 1).carried,
    },
    next,
    pendingPlan: pending?.plan ?? null,
    retries,
    card: sub.card,
    totalPaidVnd: paid.reduce((sum, item) => sum + item.totalVnd - item.refundedVnd, 0),
    invoiceCount: paid.length,
    lastPayment: last
      ? {
          id: last.id,
          plan: last.plan,
          amountVnd: last.amountVnd,
          status: last.status as PaymentAttempt['status'],
          at: last.at ?? last.createdAt,
        }
      : null,
  }
}

/* ── Lịch sử dùng ── */

function count(rows: LedgerRow[], key: (row: LedgerRow) => string) {
  const groups = new Map<string, number>()
  for (const row of rows) groups.set(key(row), (groups.get(key(row)) ?? 0) + 1)
  return [...groups]
    .map(([name, total]) => ({ key: name, count: total }))
    .sort((a, b) => b.count - a.count)
}

/** null khi không có kỳ bắt đầu ngày `from`. */
export function usageOfRecord(
  record: BillingRecord,
  rows: LedgerRow[],
  now: number,
  from?: string | null,
): Usage | null {
  const { sub } = record
  const cycles = listedCycles(sub, rows)
  const found = from ? cycles.find((item) => item.from === from) : cycles[0]
  if (!found) return null
  const current = found.index === sub.cycles.length - 1
  const today = isoDate(now)
  const list = inCycle(rows, found.cycle)
  const used = charged(list)
  // Dự báo theo 7 ngày trọn gần nhất.
  const pace = charged(within(rows, addDays(today, -7), addDays(today, -1))) / 7
  const last = found.to < today ? found.to : today
  const days = Array.from({ length: daysBetween(found.from, last) + 1 }, (_, index) => {
    const date = addDays(found.from, index)
    const items = within(list, date, date)
    return { date, sent: items.length, charged: charged(items) }
  })
  const billed = list.filter((row) => chargeOf(row) > 0)
  const splits: Record<UsageSplit, { key: string; count: number }[]> = {
    ORIGIN: count(billed, (row) => row.origin),
    FAMILY: count(billed, (row) => row.family ?? 'UNKNOWN'),
    OUTCOME: count(list, (row) => row.outcome ?? 'PROCESSING'),
  }
  return {
    cycle: { from: found.from, to: found.to, limit: allowance(sub, rows, found.index).limit },
    plan: found.cycle.plan,
    paidVnd: found.cycle.paidVnd,
    charged: used,
    sent: list.length,
    refunded: list.filter((row) => REFUNDED.includes(row.outcome)).length,
    forecast: current && pace > 0 ? Math.round(used + pace * daysBetween(today, found.to)) : null,
    days,
    splits,
    cycles: cycles.map(({ from: start, to }) => ({ from: start, to })),
  }
}

/** Từng lượt, mới nhất trước. Bỏ `from` thì lấy mọi kỳ. */
export function entriesOfRecord(
  record: BillingRecord,
  rows: LedgerRow[],
  _now: number,
  from?: string | null,
): UsageEntry[] {
  const { sub } = record
  const picked = from ? listedCycles(sub, rows).find((item) => item.from === from) : undefined
  if (from && !picked) return []
  const used = new Map<number, number>()
  const entries: UsageEntry[] = []
  // `rows` đã xếp cũ trước (ledgerRows), nên cộng dồn theo thứ tự này.
  for (const row of rows) {
    const index = sub.cycles.findIndex((item) => row.at >= item.startAt && row.at < item.endAt)
    if (index < 0) continue
    const total = (used.get(index) ?? 0) + chargeOf(row)
    used.set(index, total)
    if (picked && picked.index !== index) continue
    entries.push({ ...row, remaining: allowance(sub, rows, index).limit - total })
  }
  return entries.reverse()
}
