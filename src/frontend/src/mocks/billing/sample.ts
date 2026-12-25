/**
 * Lịch sử dùng mẫu của từng tình huống. Mọi mốc tính lùi từ lúc tạo, không ghi cứng ngày.
 * Sinh một lần rồi lưu lại, nên dòng cũ không đổi (sổ chỉ ghi thêm).
 */
import type { PlanId, UsageEntry, UsageOrigin, UsageOutcome } from '@/types/billing.types'
import type { EventFamily } from '@/types/workspace.types'
import { DAY, isoDate, startOfDay } from './dates'

export type LedgerRow = Omit<UsageEntry, 'remaining'>

export const SCENES = ['paid', 'free', 'out', 'late', 'ending', 'pending', 'fresh'] as const
export type Scene = (typeof SCENES)[number]

/** Số lượt bị trừ mỗi ngày, số cuối là hôm nay (theo mẫu 019). */
const PAID = [
  3, 4, 2, 5, 0, 1, 4, 3, 5, 2, 4, 1, 0, 3, 4, 6, 3, 2, 0, 1, 4, 3, 5, 4, 2, 1, 0, 3, 4, 2, 3, 5, 4,
  0, 1, 4, 6, 3, 5, 8, 2, 1, 5, 4, 6, 7, 3,
]
const FREE = [
  ...Array<number>(22).fill(0),
  ...[1, 0, 2, 0, 1, 1, 0, 0, 2, 0, 0, 1, 1, 0, 0, 3, 0, 1, 0, 0, 2, 0, 0, 1, 2],
]
const OUT = [...FREE.slice(0, -1), 5]

type SceneSetup = {
  plan: PlanId
  history: number[]
  /** Kỳ hiện tại bắt đầu trước lúc tạo bấy nhiêu ngày. */
  cycleAge: number
}

export const SETUPS: Record<Scene, SceneSetup> = {
  paid: { plan: 'PERSONAL', history: PAID, cycleAge: 16 },
  ending: { plan: 'PERSONAL', history: PAID, cycleAge: 16 },
  late: { plan: 'PERSONAL', history: PAID, cycleAge: 0 },
  free: { plan: 'FREE', history: FREE, cycleAge: 24 },
  out: { plan: 'FREE', history: OUT, cycleAge: 24 },
  pending: { plan: 'FREE', history: FREE, cycleAge: 24 },
  fresh: { plan: 'FREE', history: [], cycleAge: 0 },
}

const POOL: [string, EventFamily][] = [
  ['Tăng thuế nhập khẩu với linh kiện điện tử', 'TRADE'],
  ['Ngân hàng trung ương giữ nguyên lãi suất', 'INTEREST_RATE'],
  ['Siết xuất khẩu chip nhớ', 'EXPORT_CONTROL'],
  ['Miễn thuế tạm thời cho thép tấm', 'TRADE'],
  ['Danh sách hạn chế thêm 12 công ty', 'EXPORT_CONTROL'],
  ['Thuế mới với ô tô nhập khẩu', 'TRADE'],
  ['Biên bản họp về lãi suất tháng 12', 'INTEREST_RATE'],
  ['Lấy ý kiến về thuế nông sản', 'TRADE'],
  ['Giấy phép xuất khẩu thiết bị làm chip', 'EXPORT_CONTROL'],
]
const ORIGINS: UsageOrigin[] = ['URL', 'HOT_NEWS', 'URL', 'TEXT', 'URL']

/**
 * `chargedToday`: số lượt hôm nay đã có trong kho phân tích, để lịch sử mẫu chỉ bù phần còn lại
 * và tổng hôm nay đúng bằng số của tình huống.
 */
export function sampleRows(scene: Scene, now: number, chargedToday: number): LedgerRow[] {
  const { history } = SETUPS[scene]
  const todayStart = startOfDay(isoDate(now))
  const rows: LedgerRow[] = []
  let seq = 0
  history.forEach((planned, index) => {
    const isToday = index === history.length - 1
    const count = isToday ? Math.max(0, planned - chargedToday) : planned
    // Hôm nay chỉ trải tới lúc tạo; ngày trước trải trong khoảng 01:00 tới 14:00 UTC.
    const dayStart = todayStart - (history.length - 1 - index) * DAY
    const start = isToday ? dayStart : dayStart + DAY / 24
    const span = isToday ? now - dayStart : (DAY * 13) / 24
    const at = (ms: number) => new Date(Math.min(now, Math.max(dayStart, ms))).toISOString()

    for (let k = 0; k < count; k++, seq++) {
      const when = start + (span * (k + 1)) / (count + 1)
      const [title, family] = POOL[(seq * 4 + index) % POOL.length]
      const offTopic = seq % 17 === 11
      const failure: UsageOutcome | null =
        seq % 23 === 9 ? 'INTERNAL' : seq % 13 === 5 ? 'FETCH_FAILED' : null
      // Một lần lỗi được hoàn, sau đó người dùng thử lại và bị trừ.
      if (failure) {
        rows.push({
          id: `p-${1000 + seq}-loi`,
          analysisId: null,
          at: at(when - 60_000),
          title,
          origin: 'URL',
          family: null,
          outcome: failure,
          events: [
            { at: at(when - 60_000), amount: -1 },
            { at: at(when - 40_000), amount: 1 },
          ],
        })
      }
      const row: LedgerRow = {
        id: `p-${1000 + seq}`,
        analysisId: null,
        at: at(when),
        title: offTopic ? 'Lịch nghỉ lễ của các sàn giao dịch' : title,
        origin: failure ? 'RETRY' : ORIGINS[seq % ORIGINS.length],
        family: offTopic ? null : family,
        outcome: offTopic ? 'NOT_POLICY_NEWS' : 'COMPLETED',
        events: [{ at: at(when), amount: -1 }],
      }
      rows.push(row)
      if (seq % 29 === 20) {
        rows.push({
          ...row,
          id: `p-${1000 + seq}-lai`,
          at: at(when + 30_000),
          origin: 'URL',
          outcome: 'REUSED',
          events: [],
        })
      }
    }
  })
  return rows
}
