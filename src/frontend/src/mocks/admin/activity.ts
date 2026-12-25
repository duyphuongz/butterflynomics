import type { AnalysisStep } from '@/types/analysis.types'
import type { AnalysisStatus, EventFamily } from '@/types/workspace.types'
import type { Citations } from '@/types/admin.types'
import type { LlmTask } from '@/types/provider.types'

// Ảnh chụp mẫu ngày 25/12 theo UTC+7. Mỗi ngày bắt đầu lúc 00:00 UTC,
// mọi lượt phát sinh đều nằm trong cùng ngày lịch ở Việt Nam và UTC.
export const at = (day: number, hour: number, minute = 0) =>
  new Date(Date.UTC(2026, 11, day, hour - 7, minute)).toISOString()

// Mới nhất trước. Chưa có ngày đưa v5 và v2 vào dùng trong lịch sử mẫu.
export const promptHistory = {
  WRITE: [
    { name: 'v7', from: at(22, 8) },
    { name: 'v6', from: at(10, 9, 30) },
    { name: 'v5', from: '' },
  ],
  EXTRACT: [
    { name: 'v3', from: at(12, 16, 10) },
    { name: 'v2', from: '' },
  ],
}

export function promptAt(task: keyof typeof promptHistory, createdAt: string) {
  return promptHistory[task].find((v) => v.from <= createdAt)!.name
}

export type Run = {
  id: string
  userId?: string | null
  createdAt: string
  origin: 'SYSTEM' | 'USER'
  family: EventFamily | null
  status: AnalysisStatus
  step: AnalysisStep | null
  durationMs: number
  citations: Citations | null
  steps: RunStep[]
}
export const stepOrder: AnalysisStep[] = ['READ', 'EXTRACT', 'PROPAGATE', 'WRITE', 'VERIFY']
type RunStep = {
  step: AnalysisStep
  durationMs: number
  promptVersion: string | null
}

// Chỉ ghi bước đã bắt đầu. Phân bổ phần thời gian còn lại cho bước viết.
function runSteps(
  createdAt: string,
  durationMs: number,
  reading: boolean,
  finished: boolean,
): RunStep[] {
  if (reading) return [{ step: 'READ', durationMs, promptVersion: null }]
  const verify = finished ? 6000 : 0
  const durations = [3000, 8000, 1000, durationMs - 12000 - verify, verify]
  return stepOrder.slice(0, finished ? 5 : 4).map((step, i) => ({
    step,
    durationMs: durations[i],
    promptVersion: step === 'EXTRACT' || step === 'WRITE' ? promptAt(step, createdAt) : null,
  }))
}

export type Charge = {
  at: string
  runId: string | null
  origin: Run['origin']
  task: LlmTask
  model: 'big' | 'mid' | 'lite'
  calls: number
  cents: number
}

// Đầu vào từ mẫu 014 và 016. Chia số nguyên xuống từng lượt trước khi truy vấn.
// Chi phí tính bằng cent. Số lượt ở cột runs chỉ tính bài đã gọi LLM.
type Day = [
  total: number,
  user: number,
  extract: number,
  summary: number,
  filter: number,
  runs: number,
  users: number,
  cited: number,
  claims: number,
  dropped: number,
]
const december: Day[] = [
  [21, 6, 6, 2, 1, 3, 1, 46, 48, 1],
  [28, 8, 7, 3, 1, 4, 1, 61, 64, 1],
  [35, 10, 9, 4, 2, 5, 1, 76, 80, 1],
  [33, 10, 9, 4, 2, 5, 1, 76, 80, 1],
  [30, 9, 8, 3, 1, 4, 1, 61, 64, 1],
  [36, 10, 9, 4, 2, 5, 1, 76, 80, 1],
  [42, 12, 11, 5, 2, 6, 2, 91, 96, 1],
  [47, 14, 12, 5, 2, 6, 2, 91, 96, 1],
  [39, 11, 10, 4, 2, 5, 1, 76, 80, 1],
  [50, 14, 13, 6, 2, 7, 2, 107, 112, 1],
  [52, 15, 14, 6, 3, 8, 2, 122, 128, 2],
  [52, 14, 11, 7, 3, 6, 2, 93, 98, 1],
  [71, 20, 15, 9, 4, 8, 2, 124, 130, 2],
  [66, 18, 14, 9, 4, 8, 2, 124, 130, 2],
  [58, 16, 13, 8, 3, 7, 2, 109, 115, 2],
  [47, 13, 11, 6, 3, 6, 1, 93, 98, 1],
  [63, 17, 14, 8, 4, 7, 2, 109, 115, 2],
  [74, 21, 17, 9, 4, 8, 2, 125, 131, 2],
  [60, 18, 15, 7, 3, 8, 3, 118, 123, 1],
  [41, 10, 11, 5, 2, 6, 2, 86, 90, 1],
  [40, 12, 11, 5, 2, 6, 2, 78, 82, 1],
  [81, 26, 18, 10, 4, 10, 4, 150, 160, 3],
  [83, 22, 18, 10, 5, 10, 3, 158, 171, 3],
  [62, 15, 15, 8, 3, 7, 2, 120, 131, 3],
  [29, 7, 7, 3, 2, 5, 1, 58, 62, 1],
]

function share(total: number, count: number, index: number) {
  return Math.floor(total / count) + Number(index < total % count)
}

const families: EventFamily[] = ['TRADE', 'INTEREST_RATE', 'EXPORT_CONTROL']
function started(day: number, index: number) {
  if (day === 25)
    return [at(day, 14, 31), at(day, 14, 2), at(day, 11, 20), at(day, 9, 39), at(day, 8, 15)][index]
  const hour = day === 24 ? [21, 18, 14, 13, 12, 11, 10, 9, 8][index] : 21 - index
  return at(day, hour, 10)
}

function duration(day: number, index: number) {
  if (day === 25) return [14, 42, 38, 96, 42][index]
  const week = day >= 19
  if (index === 0 && (day >= 22 || (day >= 16 && day <= 18))) return week ? 88 : 81
  return (week ? 42 : 45) + [0, -6, 0, 8, -10, 0, 13, -4, 0, 5][index]
}

export function activity(healthy: boolean) {
  const runs: Run[] = []
  const charges: Charge[] = []
  let fallbackCents = 31
  for (let day = 25; day >= 1; day--) {
    const [total, user, extract, summary, filter, called, users, cited, claims, dropped] =
      december[day - 1]
    // Hai nghiệp vụ tin nóng được tính riêng, không chia vào giá mỗi bài.
    const newsAt = at(day, day === 25 ? 10 : 16)
    const news = { at: newsAt, runId: null, origin: 'SYSTEM', model: 'lite' } as const
    const summaries = day >= 19 ? [23, 17, 17, 33, 33, 27, 10][day - 19] : share(350, 18, day - 1)
    charges.push(
      { ...news, task: 'NEWS_SUMMARY', calls: summaries, cents: summary },
      { ...news, task: 'NEWS_FILTER', calls: filter * 20, cents: filter },
    )

    const readFailure = day === 24 && !healthy
    const writeFailure = day === 25 && !healthy
    const completed = called - Number(writeFailure) - Number(day === 25)
    const systems = called - users - Number(writeFailure)
    const systemCost = total - summary - filter - user - (writeFailure ? 2 : 0)
    const misses = healthy && day >= 19 ? [4, 3, 3, 7, 6, 6, 2][day - 19] : claims - cited
    let userIndex = 0,
      systemIndex = 0,
      completedIndex = 0,
      paidIndex = 0
    for (let i = 0; i < called + Number(readFailure); i++) {
      const id = 'an-' + (2048 - runs.length).toString(16)
      const reading = readFailure && i === 2
      const writing = writeFailure && i === 3
      const running = day === 25 && i === 0
      const status = reading || writing ? 'FAILED' : running ? 'PROCESSING' : 'COMPLETED'
      const sent = reading || (userIndex < users && (i % 3 === 1 || (day === 22 && i === 9)))
      const origin = sent ? 'USER' : 'SYSTEM'
      const createdAt = started(day, i)
      let citations: Citations | null = null
      if (status === 'COMPLETED') {
        const n = completedIndex++
        const missing = share(misses, completed, n)
        const removed = share(dropped, completed, n)
        citations = {
          cited: share(claims, completed, n) - missing,
          speculative: missing - removed,
          dropped: removed,
        }
      }
      const durationMs = (reading ? 30 : duration(day, i)) * 1000
      runs.push({
        id,
        userId: sent
          ? `user-${(runs.filter((run) => run.origin === 'USER').length % 18) + 1}`
          : null,
        origin,
        createdAt,
        family: reading ? null : families[runs.length % families.length],
        status,
        step: reading ? 'READ' : writing || running ? 'WRITE' : null,
        durationMs,
        steps: runSteps(createdAt, durationMs, reading, status === 'COMPLETED'),
        citations,
      })
      if (reading) continue
      const cost = writing
        ? 2
        : sent
          ? share(user, users, userIndex++)
          : share(systemCost, systems, systemIndex++)
      const extracted = share(extract, called, paidIndex++)
      const charge = { at: createdAt, runId: id, origin } as const
      charges.push({
        ...charge,
        task: 'EXTRACT',
        model: 'lite',
        calls: i === 1 && day >= 22 && day <= 24 ? 2 : 1,
        cents: extracted,
      })
      const written = cost - extracted
      const fallback = day <= 11 && written > 0 && written <= fallbackCents
      if (fallback) fallbackCents -= written
      charges.push({
        ...charge,
        task: 'WRITE',
        model: fallback ? 'mid' : 'big',
        calls: writing ? 3 : 1,
        cents: written,
      })
    }
  }
  return { runs, charges }
}
