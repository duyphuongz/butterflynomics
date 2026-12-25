import { ledgerReport, mockScore } from '@/mocks/analysisReports'
import { failing } from '@/mocks/mockFlags'
import { fail, ok, unavailable } from '@/mocks/responses'
import type { AnalysisDetail } from '@/types/analysis.types'
import type {
  HitCount,
  LedgerEntry,
  LedgerPage,
  LedgerSummary,
  NotScoredReason,
} from '@/types/ledger.types'

/**
 * Backend giả của Sổ dự đoán: 24 bài mẫu, tổng kết và chuỗi cộng dồn đều tính từ 24 bài này.
 * Trang một bài lấy cùng 24 bài đó, kèm báo cáo mẫu và chi tiết điểm khớp số ở danh sách.
 *
 * Dữ liệu đứng ở mốc 25/12/2026. Một "phiên" là một ngày từ thứ Hai tới thứ Sáu.
 * Lịch nghỉ lễ của sàn (26/11, 25/12) bị bỏ qua: mock coi các ngày lễ đó là phiên bình thường.
 *
 * Thử trạng thái: `bfn.mock.ledger` = empty | unscored | few.
 * Thử lỗi: thêm `ledger-page`, `ledger-summary` hoặc `report` (trang một bài) vào `bfn.mock.fail`.
 */

/** Ngày chấm: phiên thứ năm sau ngày công bố. */
function fifthSession(date: string) {
  const day = new Date(`${date}T00:00:00Z`)
  for (let left = 5; left > 0;) {
    day.setUTCDate(day.getUTCDate() + 1)
    if (day.getUTCDay() % 6 !== 0) left--
  }
  return day.toISOString().slice(0, 10)
}

const families = ['TRADE', 'EXPORT_CONTROL', 'INTEREST_RATE'] as const
const subjects = {
  TRADE: 'thuế bổ sung với linh kiện',
  EXPORT_CONTROL: 'kiểm soát xuất khẩu thiết bị',
  INTEREST_RATE: 'điều chỉnh lãi suất',
}

type Outcome =
  /** baseline null: không tính được cách đơn giản cho sự kiện này. */
  | { hits: number; evaluated: number; baseline: number | null }
  | { pending: true }
  | { reason: NotScoredReason }

/** [số bài, ngày công bố, thời điểm khóa (UTC), kết quả]. */
const rows: [number, string | null, string, Outcome][] = [
  [1, '2026-10-29', '2026-10-29T14:05:00Z', { hits: 6, evaluated: 10, baseline: 5 }],
  [2, '2026-11-03', '2026-11-03T15:20:00Z', { hits: 5, evaluated: 9, baseline: null }],
  [3, '2026-11-05', '2026-11-05T13:40:00Z', { hits: 4, evaluated: 8, baseline: 5 }],
  [4, '2026-11-09', '2026-11-09T16:10:00Z', { hits: 7, evaluated: 10, baseline: 5 }],
  [5, '2026-11-12', '2026-11-12T14:55:00Z', { hits: 5, evaluated: 10, baseline: 6 }],
  [6, '2026-11-16', '2026-11-16T17:30:00Z', { hits: 6, evaluated: 9, baseline: 4 }],
  [7, '2026-11-18', '2026-11-18T15:05:00Z', { hits: 4, evaluated: 10, baseline: 5 }],
  [8, '2026-11-20', '2026-11-20T18:45:00Z', { hits: 7, evaluated: 9, baseline: 5 }],
  [9, '2026-11-24', '2026-11-24T14:25:00Z', { hits: 5, evaluated: 8, baseline: 4 }],
  [10, '2026-12-01', '2026-12-01T16:50:00Z', { hits: 6, evaluated: 10, baseline: 6 }],
  [11, '2026-12-02', '2026-12-02T13:15:00Z', { hits: 3, evaluated: 8, baseline: null }],
  [12, '2026-12-04', '2026-12-04T19:35:00Z', { hits: 6, evaluated: 10, baseline: 5 }],
  [13, '2026-12-08', '2026-12-08T14:40:00Z', { hits: 4, evaluated: 9, baseline: 5 }],
  [14, '2026-12-08', '2026-12-08T18:00:00Z', { hits: 7, evaluated: 10, baseline: 6 }],
  [15, '2026-12-15', '2026-12-15T15:10:00Z', { hits: 6, evaluated: 10, baseline: 5 }],
  [16, '2026-12-21', '2026-12-21T14:30:00Z', { pending: true }],
  [17, '2026-12-22', '2026-12-22T16:05:00Z', { pending: true }],
  [18, '2026-12-23', '2026-12-23T13:55:00Z', { pending: true }],
  [19, '2026-12-24', '2026-12-24T14:15:00Z', { pending: true }],
  [20, '2026-12-24', '2026-12-24T17:45:00Z', { pending: true }],
  // Công bố 10/12 nhưng tới 14/12 mới khóa, sau khi phiên 11/12 đã đóng cửa.
  [21, '2026-12-10', '2026-12-14T09:12:00Z', { reason: 'LOCKED_LATE' }],
  [22, null, '2026-12-11T15:25:00Z', { reason: 'ANNOUNCED_DATE_MISSING' }],
  [23, '2026-12-03', '2026-12-03T16:35:00Z', { reason: 'PRICE_DATA_MISSING' }],
  [24, '2026-11-25', '2026-11-25T14:50:00Z', { reason: 'TOO_FEW_COMPANIES' }],
]

function entry([n, announcedAt, lockedAt, outcome]: (typeof rows)[number]): LedgerEntry {
  const family = families[(n - 1) % families.length]
  const scoring: LedgerEntry['scoring'] =
    'reason' in outcome
      ? { state: 'NOT_SCORED', reason: outcome.reason }
      : 'pending' in outcome
        ? { state: 'PENDING', expectedAt: fifthSession(announcedAt!) }
        : {
            state: 'SCORED',
            scoredAt: `${fifthSession(announcedAt!)}T21:30:00Z`,
            directionalHits: outcome.hits,
            evaluatedCount: outcome.evaluated,
          }
  return {
    analysisId: `ledger-sample-${n}`,
    title: `Sự kiện mẫu ${n}: ${subjects[family]}`,
    family,
    announcedAt,
    lockedAt,
    scoring,
    baseline:
      'baseline' in outcome && outcome.baseline !== null
        ? { hits: outcome.baseline, evaluated: outcome.evaluated }
        : null,
  }
}

/** Mới khóa trước; trùng giờ khóa thì theo mã để thứ tự luôn cố định. */
const newestFirst = (a: LedgerEntry, b: LedgerEntry) =>
  b.lockedAt.localeCompare(a.lockedAt) || b.analysisId.localeCompare(a.analysisId)

/** Xuất ra để test chèn thêm bài giữa hai lượt tải. */
export const ledgerEntries: LedgerEntry[] = rows.map(entry)

const add = (a: HitCount, b: HitCount): HitCount => ({
  hits: a.hits + b.hits,
  evaluated: a.evaluated + b.evaluated,
})
const none: HitCount = { hits: 0, evaluated: 0 }

export function summarize(entries: LedgerEntry[]): LedgerSummary {
  const scored = entries.flatMap((e) =>
    e.scoring.state === 'SCORED' ? [{ ...e.scoring, baseline: e.baseline }] : [],
  )
  const hits = (s: (typeof scored)[number]): HitCount => ({
    hits: s.directionalHits,
    evaluated: s.evaluatedCount,
  })

  // Hai bên chỉ cộng trên các sự kiện tính được cả hai.
  let system = none
  let baseline = none
  const points: LedgerSummary['timeline'] = scored
    .flatMap((s) => (s.baseline ? [{ ...s, baseline: s.baseline }] : []))
    .sort((a, b) => a.scoredAt.localeCompare(b.scoredAt))
    .map((s, i) => {
      system = add(system, hits(s))
      baseline = add(baseline, s.baseline)
      return { date: s.scoredAt.slice(0, 10), events: i + 1, system, baseline }
    })
  const pending = entries.flatMap((e) => (e.scoring.state === 'PENDING' ? [e.scoring] : []))

  return {
    scoredEvents: scored.length,
    pendingEvents: pending.length,
    notScoredEvents: entries.length - scored.length - pending.length,
    system: scored.map(hits).reduce(add, none),
    comparison: points.length ? { events: points.length, system, baseline } : null,
    nextScoringAt: pending.flatMap((s) => (s.expectedAt ? [s.expectedAt] : [])).sort()[0] ?? null,
    // Mỗi ngày chấm một điểm: giữ số cộng dồn sau bài cuối cùng của ngày.
    timeline: points.filter((point, i) => point.date !== points[i + 1]?.date),
  }
}

function entriesForScenario() {
  let flag: string | null = null
  try {
    flag = localStorage.getItem('bfn.mock.ledger')
  } catch {
    /* storage lỗi: dùng dữ liệu mặc định */
  }
  if (flag === 'empty') return []
  if (flag === 'unscored') return ledgerEntries.filter((e) => e.scoring.state !== 'SCORED')
  if (flag === 'few')
    // Bốn bài đã chấm đầu tiên, trong đó ba bài so được.
    return ledgerEntries.filter(
      (e) => e.scoring.state !== 'SCORED' || Number(e.analysisId.split('-').at(-1)) <= 4,
    )
  return ledgerEntries
}

/**
 * Một bài trong sổ kèm báo cáo đã khóa, hoặc null nếu mã không có trong sổ.
 * Bài trong sổ luôn là phân tích của hệ thống, nên workspaceMock cũng dùng hàm này.
 */
export function ledgerDetail(id: string): Extract<AnalysisDetail, { status: 'COMPLETED' }> | null {
  const item = entriesForScenario().find((e) => e.analysisId === id)
  if (!item) return null
  const summary = {
    id,
    title: item.title,
    source: {
      type: 'URL' as const,
      url: `https://example.com/ledger/${id}`,
      publisher: 'Nguồn mẫu',
    },
    family: item.family,
    createdAt: new Date(Date.parse(item.lockedAt) - 45_000).toISOString(),
    scoring: item.scoring,
  }
  const report = ledgerReport(
    { ...summary, status: 'COMPLETED', completedAt: item.lockedAt, failure: null },
    item.announcedAt,
    item.scoring.state === 'NOT_SCORED' && item.scoring.reason === 'TOO_FEW_COMPANIES',
  )
  return {
    ...summary,
    origin: 'SYSTEM',
    status: 'COMPLETED',
    completedAt: item.lockedAt,
    report,
    score: item.scoring.state === 'SCORED' ? mockScore(report, item.scoring, item.baseline) : null,
  }
}

const states = ['SCORED', 'PENDING', 'NOT_SCORED']

export function handleLedgerRequest(method: string, url: URL): Response | null {
  const isSummary = url.pathname === '/api/ledger/summary'
  const one = /^\/api\/ledger\/([^/]+)$/.exec(url.pathname)
  if (method === 'GET' && one && !isSummary) {
    if (failing('report')) return unavailable()
    const detail = ledgerDetail(decodeURIComponent(one[1]))
    // Mã lạ, bài người dùng dán, bài chưa xong: cùng một câu trả lời, không lộ bài riêng tư.
    return detail ? ok(detail) : fail(404, 'NOT_FOUND', 'Analysis not found')
  }
  if (method !== 'GET' || (!isSummary && url.pathname !== '/api/ledger')) return null
  if (failing(isSummary ? 'ledger-summary' : 'ledger-page')) return unavailable()
  const entries = entriesForScenario()
  if (isSummary) return ok(summarize(entries))

  const status = url.searchParams.get('status')
  const family = url.searchParams.get('family')
  const cursor = url.searchParams.get('cursor')
  const limit = url.searchParams.get('limit') ?? '20'
  // Con trỏ là mã bài cuối đã tải: bài mới chèn lên đầu không làm lệch trang sau.
  const last = cursor ? entries.find((e) => e.analysisId === cursor) : undefined
  if (
    (status && !states.includes(status)) ||
    (family && !families.some((f) => f === family)) ||
    !/^\d+$/.test(limit) ||
    Number(limit) < 1 ||
    Number(limit) > 100 ||
    (cursor && !last)
  )
    return fail(400, 'VALIDATION_FAILED', 'Invalid filter')

  const after = entries
    .filter((e) => (!status || e.scoring.state === status) && (!family || e.family === family))
    .filter((e) => !last || newestFirst(last, e) < 0)
    .sort(newestFirst)
  const items = after.slice(0, Number(limit))
  const page: LedgerPage = {
    items,
    nextCursor: after.length > items.length ? items[items.length - 1].analysisId : null,
  }
  return ok(page)
}
