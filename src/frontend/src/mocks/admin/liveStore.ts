/**
 * Kho của trang Theo dõi trực tiếp trong backend giả. Không nhập mock nào khác,
 * để `workspaceMock` đọc được giờ giữ hàng chờ mà không tạo vòng phụ thuộc.
 *
 * - `bfn.mock.live` = `fast`: bài mẫu chạy nhanh gấp 10.
 * - `bfn.mock.liveState` (`.empty` cho kịch bản trống): bài mẫu và đồng hồ của chúng.
 * - `bfn.mock.liveControl`: các lần giữ hàng chờ, nhật ký quản trị, bước dừng của bài thật.
 */
import type { AnalysisStep } from '@/types/analysis.types'
import type { LiveActor, LiveCode, LiveRun, LiveStatus } from '@/types/live.types'

/** Một việc trong kịch bản. `t` là giây tính từ lúc bài bắt đầu. */
export type Act = {
  t: number
  step: AnalysisStep
  actor: LiveActor
  code: LiveCode
  params: Record<string, string | number>
  /** Trong kịch bản là lite, mid, big; lúc tạo bài đổi thành tên model đang đặt. */
  model?: string
  tokens?: { in: number; out: number }
  /** Phần nghìn USD, để cộng không lệch. */
  mills?: number
  failed?: boolean
}

export type SampleRun = {
  id: string
  origin: LiveRun['origin']
  family: LiveRun['family']
  status: LiveStatus
  /** Các mốc dưới đây theo đồng hồ của bài mẫu (ms). */
  queuedAt: number
  startedAt: number | null
  endedAt: number | null
  /** Đã phát tới đâu là do thời gian, phần sau có thể viết lại khi quản trị can thiệp. */
  acts: Act[]
  seconds: number
  outcome: 'DONE' | 'FAILED'
  backup: boolean
}

export type SampleState = {
  schema: 1
  /** Đồng hồ bài mẫu: virtual = virtual0 + (now - real) * speed. */
  clock: { real: number; virtual: number; speed: number }
  /** Lúc một chỗ chạy trống gần nhất. */
  freeAt: number
  /** Số của mã bài mẫu tiếp theo. */
  next: number
  runs: SampleRun[]
}

export type AdminLogEntry = {
  id: string
  at: string
  by: string
  action: 'STOP' | 'REMOVE' | 'BACKUP' | 'MOVE_FIRST' | 'HOLD' | 'RELEASE'
  runId: string | null
}

export type Control = {
  schema: 1
  /** Giờ thật. `to` null: đang giữ. */
  holds: { from: number; to: number | null }[]
  /** Chỉ thêm, không sửa, không xóa (spec 015). */
  log: AdminLogEntry[]
  /** Bài của người dùng bị dừng: bước lúc dừng, null nếu còn đang chờ. */
  stopped: Record<string, AnalysisStep | null>
  /** Mã bài được cho chạy trước, mới nhất đứng đầu. */
  first: string[]
}

const memory = new Map<string, string>()

function read<T extends { schema: 1 }>(key: string): T | null {
  try {
    const raw = memory.get(key) ?? localStorage.getItem(key)
    const value = raw ? (JSON.parse(raw) as T) : null
    return value?.schema === 1 ? value : null
  } catch {
    return null
  }
}

function write(key: string, value: unknown) {
  const json = JSON.stringify(value)
  try {
    localStorage.setItem(key, json)
    memory.delete(key)
  } catch {
    memory.set(key, json)
  }
}

const stateKey = (empty: boolean) => 'bfn.mock.liveState' + (empty ? '.empty' : '')
export const readState = (empty: boolean) => read<SampleState>(stateKey(empty))
export const saveState = (state: SampleState, empty: boolean) => write(stateKey(empty), state)

export const readControl = (): Control =>
  read<Control>('bfn.mock.liveControl') ?? {
    schema: 1,
    holds: [],
    log: [],
    stopped: {},
    first: [],
  }
export const saveControl = (control: Control) => write('bfn.mock.liveControl', control)

export const isHolding = (control: Control) => control.holds.at(-1)?.to === null

export function fastFlag() {
  try {
    return localStorage.getItem('bfn.mock.live') === 'fast'
  } catch {
    return false
  }
}

/**
 * Giờ nhận bài sau khi tính giữ hàng chờ: bài đang xếp hàng lúc bị giữ chỉ bắt đầu khi
 * quản trị cho chạy tiếp. Bài đã chạy thì không bị ảnh hưởng.
 */
export function heldStart(createdAt: number, queuedMs: number, now: number) {
  let start = createdAt
  for (const hold of readControl().holds) {
    const begin = start + queuedMs
    if (hold.from <= begin && (hold.to === null || hold.to > begin))
      start = hold.to === null ? now : hold.to - queuedMs
  }
  return start
}
