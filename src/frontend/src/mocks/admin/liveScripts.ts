/**
 * Kịch bản các bài mẫu của trang Theo dõi trực tiếp, theo bản mẫu 014-mau/live.tsx.
 * Bài USER được dựng không có params lộ nội dung ngay từ đầu, không che sau.
 */
import type { LiveRun } from '@/types/live.types'
import type { Act } from './liveStore'

export type ScriptName = 'smooth' | 'bumpy' | 'slow' | 'broken'

type Family = NonNullable<LiveRun['family']>

// Từ khóa tìm và tên đối tượng: chỉ đưa vào bài hệ thống tự chạy.
const topics: Record<Family, { query: string; names: string; missing: string }> = {
  TRADE: {
    query: 'tariffs electronic components',
    names: 'Trung Quốc, Linh kiện điện tử, Lắp ráp điện tử',
    missing: 'Công ty K',
  },
  INTEREST_RATE: {
    query: 'central bank interest rate',
    names: 'Mỹ, Bất động sản, Ngân hàng',
    missing: 'Công ty M',
  },
  EXPORT_CONTROL: {
    query: 'export controls semiconductor equipment',
    names: 'Trung Quốc, Thiết bị bán dẫn, Lắp ráp điện tử',
    missing: 'Công ty K',
  },
  OTHER: { query: 'policy support exporters', names: 'Mỹ', missing: 'Công ty K' },
}

/** Ba bước đầu, giống nhau ở mọi kịch bản. */
function before(origin: LiveRun['origin'], family: Family): Act[] {
  const system = origin === 'SYSTEM'
  const { query, names, missing } = topics[family]
  return [
    { t: 0, step: 'READ', actor: 'EXTERNAL', code: 'SOURCE_FETCHED', params: {} },
    {
      t: 1,
      step: 'READ',
      actor: 'EXTERNAL',
      code: 'RELATED_SEARCHED',
      params: system ? { query, found: 3 } : { found: 3 },
    },
    { t: 2, step: 'READ', actor: 'EXTERNAL', code: 'RELATED_FETCHED', params: { count: 3 } },
    {
      t: 3,
      step: 'EXTRACT',
      actor: 'AI',
      code: 'EVENT_EXTRACTED',
      params: {},
      model: 'lite',
      tokens: { in: 2310, out: 480 },
      mills: 18,
    },
    {
      t: 10,
      step: 'EXTRACT',
      actor: 'ALGORITHM',
      code: 'ENTITIES_LINKED',
      params: system ? { linked: 3, total: 4, names, missing } : { linked: 3, total: 4 },
    },
    {
      t: 11,
      step: 'PROPAGATE',
      actor: 'ALGORITHM',
      code: 'PATHS_PROPAGATED',
      params: { iterations: 24, nodes: 13 },
    },
  ]
}

/** Viết báo cáo rồi kiểm tra trích dẫn, bắt đầu ở giây `t`. `parts`: giây xong từng phần. */
export function writing(t: number, model: 'mid' | 'big', parts = [8, 16, 24]): Act[] {
  const end = t + parts[parts.length - 1]
  return [
    {
      t,
      step: 'WRITE',
      actor: 'AI',
      code: 'WRITE_STARTED',
      params: { evidence: 18 },
      model,
      tokens: { in: 8900, out: 0 },
      mills: 18,
    },
    ...parts.map<Act>((offset, i) => ({
      t: t + offset,
      step: 'WRITE',
      actor: 'AI',
      code: 'WRITE_PART_DONE',
      params: { part: i + 1, parts: parts.length },
      model,
      tokens: { in: 0, out: [560, 610, 550][i] },
      mills: 7,
    })),
    {
      t: end + 1,
      step: 'VERIFY',
      actor: 'ALGORITHM',
      code: 'CITATIONS_CHECKING',
      params: { claims: 17 },
    },
    {
      t: end + 6,
      step: 'VERIFY',
      actor: 'ALGORITHM',
      code: 'CITATIONS_CHECKED',
      params: { cited: 16, speculative: 1, dropped: 0 },
    },
    { t: end + 7, step: 'VERIFY', actor: 'SYSTEM', code: 'REPORT_LOCKED', params: {} },
  ]
}

/** Số giây của bài: một giây sau việc cuối. */
export const secondsOf = (acts: Act[]) => acts[acts.length - 1].t + 1

/** Model lớn bị từ chối vì gọi quá dày, gọi lại hai lần vẫn bị. */
function rejected(): Act[] {
  const failed = { step: 'WRITE', failed: true } as const
  return [
    {
      ...failed,
      t: 12,
      actor: 'AI',
      code: 'LLM_REJECTED',
      params: { error: 'LLM_RATE_LIMIT' },
      model: 'big',
    },
    {
      ...failed,
      t: 16,
      actor: 'SYSTEM',
      code: 'LLM_RETRY_FAILED',
      params: { attempt: 1, waitSeconds: 4 },
    },
    {
      ...failed,
      t: 24,
      actor: 'SYSTEM',
      code: 'LLM_RETRY_FAILED',
      params: { attempt: 2, waitSeconds: 8 },
    },
  ]
}

export function script(name: ScriptName, origin: LiveRun['origin'], family: Family): Act[] {
  const start = before(origin, family)
  if (name === 'smooth') return [...start, ...writing(12, 'big')]
  // Viết lâu: quá p95 trước khi xong.
  if (name === 'slow') return [...start, ...writing(12, 'big', [48, 80, 108])]
  if (name === 'bumpy')
    return [
      ...start,
      ...rejected(),
      { t: 24, step: 'WRITE', actor: 'SYSTEM', code: 'BACKUP_AUTO', params: {}, failed: true },
      ...writing(25, 'mid'),
    ]
  return [
    ...start,
    ...rejected(),
    {
      t: 40,
      step: 'WRITE',
      actor: 'SYSTEM',
      code: 'RUN_FAILED',
      params: { error: 'LLM_RATE_LIMIT' },
      failed: true,
    },
  ]
}
