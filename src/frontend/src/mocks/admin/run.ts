import { getLanguage } from '@/hooks/useLanguage'
import type { AdminRun } from '@/types/admin.types'
import { stepOrder, type Run } from './activity'
import { runRow } from './ai'
import type { AdminData } from './data'
import { graphNodes } from './graphRecords'

export const unmatched = [
  { name: 'Công ty K', kind: 'COMPANY' },
  { name: 'Pin lưu trữ năng lượng', kind: 'PRODUCT' },
  { name: 'Công ty M', kind: 'COMPANY' },
] as const
// Tên bổ sung trong từng bài hệ thống, mới nhất trước. Có cả bài ngoài tuần.
const mentions = [0, 0, 1, 2, 0, 1, 0, 1, 2, 0, 1, 0]
const linked = [
  { mention: 'Trung Quốc', node: graphNodes['trung-quoc'], score: 0.99 },
  { mention: 'Linh kiện điện tử', node: graphNodes['linh-kien'], score: 0.96 },
  { mention: 'Các hãng lắp ráp', node: graphNodes['lap-rap'], score: 0.62 },
]
const sentences = {
  vi: [
    'Nhà cung cấp có nhà máy ở nước khác có thể nhận thêm đơn hàng.',
    'Chi phí vận chuyển có thể tăng trong ngắn hạn.',
  ],
  en: [
    'Suppliers with factories in other countries may receive more orders.',
    'Shipping costs may increase in the short term.',
  ],
}

export function systemContent(run: Run, index: number): AdminRun['content'] {
  if (run.origin !== 'SYSTEM') return null
  const extra = unmatched[mentions[index % 40]]
  const links = extra ? [...linked, { mention: extra.name, node: null, score: null }] : linked
  const missing = run.citations
  const texts = sentences[getLanguage()]
  const extracted = run.steps.some((s) => s.step === 'EXTRACT')
  const propagated = run.steps.some((s) => s.step === 'PROPAGATE')
  return {
    title:
      run.family === 'TRADE'
        ? 'Notice of modification: additional tariffs on electronic components'
        : run.family === 'INTEREST_RATE'
          ? 'Central bank revises interest rates'
          : 'Revised export controls on electronic components',
    clusterSize: 12,
    links: extracted ? links : [],
    topNodes: propagated ? [graphNodes['cong-ty-c'], graphNodes['cong-ty-h']] : [],
    uncited: missing
      ? Array.from({ length: missing.speculative + missing.dropped }, (_, i) => ({
          text: texts[i],
          dropped: i >= missing.speculative,
        }))
      : [],
  }
}

export function runFor(data: AdminData, id: string): AdminRun | undefined {
  const run = data.runs.find((r) => r.id === id)
  if (!run) return
  const charges = data.charges.filter((c) => c.runId === id)
  const failure = data.errors.find((e) => e.analysisId === id)
  const propagated = run.steps.some((s) => s.step === 'PROPAGATE')
  const steps = stepOrder.map<AdminRun['steps'][number]>((step) => {
    const started = run.steps.find((s) => s.step === step)
    const charge = charges.find((c) => c.task === step)
    const failed = failure?.step === step ? failure : null
    const error = failed ? { code: failed.code, message: failed.message } : null
    const calls = charge?.calls ?? 0
    const status = !started
      ? run.status === 'FAILED'
        ? 'SKIPPED'
        : 'WAITING'
      : error
        ? 'FAILED'
        : run.step === step && run.status === 'PROCESSING'
          ? 'RUNNING'
          : 'DONE'
    const counts: Record<string, number> = {}
    if (status === 'DONE') {
      if (step === 'READ') counts.characters = 6240
      if (step === 'EXTRACT') {
        counts.mentions = run.content?.links.length ?? 4
        counts.linked = run.content?.links.filter((l) => l.node).length ?? 3
        counts.validAttempt = calls
      }
      if (step === 'PROPAGATE') {
        counts.iterations = 24
        counts.converged = 1
        counts.nodes = 13
        counts.edges = 16
      }
    }
    if (started && step === 'WRITE') counts.evidence = 18
    return {
      step,
      status,
      durationMs: started?.durationMs ?? null,
      model: charge?.model ?? null,
      promptVersion: started?.promptVersion ?? null,
      calls,
      retries: Math.max(0, (failed?.attempts ?? calls) - 1),
      tokens:
        !charge || status !== 'DONE'
          ? null
          : step === 'WRITE'
            ? { in: 8900, out: 1720 }
            : { in: 2310, out: 480 },
      error,
      counts,
    }
  })
  return {
    ...runRow(run, charges),
    graphAsOf: propagated ? run.createdAt.slice(0, 10) : null,
    configVersion: propagated ? 'v1.2' : null,
    steps,
    content: run.content,
  }
}
