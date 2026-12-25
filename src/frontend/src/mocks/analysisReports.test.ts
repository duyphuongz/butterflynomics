import { beforeEach, describe, expect, it } from 'vitest'
import type { AnalysisDetail, AnalysisReport, Claim } from '@/types/analysis.types'
import { mockScore } from './analysisReports'
import { DEMO_ACCOUNT } from './demoAccount'
import { handleLedgerRequest } from './ledgerMock'
import { handleWorkspaceRequest, MOCK_PROCESSING_MS } from './workspaceMock'

type User = { userId: string; email: string }
const demo: User = { userId: 'demo-user', email: DEMO_ACCOUNT.email }
const other: User = { userId: 'u-other', email: 'khac@example.com' }
const NOW = Date.parse('2026-12-15T12:00:00Z')
const DAY = 86_400_000

const call = (
  method: string,
  target: string,
  user: User | null = demo,
  now = NOW,
  body: Record<string, string> = {},
) => {
  const url = new URL(target, 'http://mock.local')
  return handleWorkspaceRequest(method, url.pathname, url.searchParams, body, user, now)!
}
const detail = async (id: string, user = demo, now = NOW): Promise<AnalysisDetail> =>
  (await call('GET', `/api/analyses/${id}`, user, now).json()).data
const report = async (id: string, user = demo, now = NOW) => {
  const item = await detail(id, user, now)
  if (item.status !== 'COMPLETED') throw new Error(`${id}: ${item.status}`)
  return item.report
}
const submit = async (url: string, now = NOW): Promise<string> =>
  (await call('POST', '/api/me/analyses', other, now, { type: 'URL', url }).json()).data.id

function claimsOf(r: AnalysisReport): Claim[] {
  return [
    ...r.summary,
    ...r.mechanisms.flatMap((m) => m.claims),
    ...[...(r.ranking?.adverse ?? []), ...(r.ranking?.beneficial ?? [])].map((e) => e.explanation),
    ...r.similarEvents.flatMap((e) => [e.similarity, e.reaction]),
    ...r.caveats,
    ...r.watchlist.map((w) => w.description),
  ]
}

const REPORTS = [
  'a-demo-1',
  'a-demo-3',
  'a-demo-4',
  'a-demo-5',
  'a-demo-6',
  'sys-h-1',
  // Ba họ của Sổ dự đoán và bài "quá ít công ty".
  'ledger-sample-1',
  'ledger-sample-2',
  'ledger-sample-3',
  'ledger-sample-24',
]

beforeEach(() => localStorage.clear())

describe('báo cáo mẫu', () => {
  it.each(REPORTS)('%s đúng ràng buộc của hợp đồng', async (id) => {
    const r = await report(id)
    const cited = new Set(r.citations.map((c) => c.id))
    const documents = new Set(r.sources.map((s) => s.id))
    expect(cited.size).toBe(r.citations.length)
    expect(documents.size).toBe(r.sources.length)
    expect(r.citations.every((c) => documents.has(c.sourceId))).toBe(true)

    const used = claimsOf(r).flatMap((c) => c.citationIds)
    expect(used.filter((c) => !cited.has(c))).toEqual([])
    expect(r.summary).toHaveLength(3)
    expect(r.caveats.length).toBeGreaterThan(0)
    expect(r.coverage.matched + r.coverage.missing.length).toBe(r.coverage.total)

    for (const list of [r.ranking?.adverse ?? [], r.ranking?.beneficial ?? []]) {
      expect(list.map((e) => e.score)).toEqual(list.map((e) => e.score).sort((x, y) => y - x))
      for (const item of list) {
        expect(item.score).toBeGreaterThan(0)
        expect(item.score).toBeLessThanOrEqual(1)
        expect(item.path.at(-1)?.to).toBe(item.name)
        item.path.forEach((edge, i) => {
          expect(cited.has(edge.citationId)).toBe(true)
          if (i > 0) expect(edge.from).toBe(item.path[i - 1].to)
        })
      }
    }
  })

  it('đủ các trường hợp cần xem ở giao diện', async () => {
    const full = await report('a-demo-1')
    expect(full.ranking!.adverse.filter((e) => e.kind === 'COMPANY')).toHaveLength(7)
    expect(full.ranking!.beneficial.some((e) => e.kind === 'INDUSTRY')).toBe(false)
    expect(claimsOf(full).some((c) => c.citationIds.length === 0)).toBe(true)

    const low = await report('a-demo-3')
    expect(low.coverage.confidence).toBe('LOW')
    expect(low.similarEvents).toEqual([])
    expect(low.ranking!.beneficial).toEqual([])

    const unranked = await report('a-demo-6')
    expect(unranked.ranking).toBeNull()
    expect(unranked.mechanisms).toEqual([])

    const pasted = await report('a-demo-5')
    expect(pasted.sources.some((s) => s.url === null)).toBe(true)
  })

  it('phân tích đã chấm có đủ số công ty được chấm', async () => {
    for (const id of ['a-demo-4', 'a-demo-5']) {
      const item = await detail(id)
      if (item.status !== 'COMPLETED' || item.scoring?.state !== 'SCORED') throw new Error(id)
      const { adverse, beneficial } = item.report.ranking!
      const companies = [...adverse, ...beneficial].filter((e) => e.kind === 'COMPANY')
      expect(companies.length).toBeGreaterThanOrEqual(item.scoring.evaluatedCount)
    }
  })

  it('chi tiết điểm chỉ có ở bài đã chấm, khớp số đúng chiều của bài', async () => {
    for (const id of ['a-demo-4', 'a-demo-5']) {
      const item = await detail(id)
      if (item.status !== 'COMPLETED' || item.scoring?.state !== 'SCORED') throw new Error(id)
      expect(item.score!.companies).toHaveLength(item.scoring.evaluatedCount)
      expect(item.score!.companies.filter((c) => c.hit)).toHaveLength(item.scoring.directionalHits)
      expect(item.score!.scoredAt).toBe(item.scoring.scoredAt)
      expect(item.score!.baseline?.evaluated).toBe(item.scoring.evaluatedCount)
    }
    for (const id of ['a-demo-1', 'a-demo-6', 'sys-h-1'])
      expect(await detail(id)).toMatchObject({ score: null })
  })

  it('bài trong sổ: tài khoản nào cũng mở được trong workspace, giống trang công khai', async () => {
    const item = await detail('ledger-sample-1', other)
    expect(item).toMatchObject({ origin: 'SYSTEM', status: 'COMPLETED' })
    const url = new URL('http://m/api/ledger/ledger-sample-1')
    expect(item).toEqual((await handleLedgerRequest('GET', url)!.json()).data)
  })

  it('không chấm khi báo cáo thiếu công ty', async () => {
    const scoring = { scoredAt: '2026-12-01T00:00:00Z', directionalHits: 2, evaluatedCount: 3 }
    const few = await report('ledger-sample-24')
    expect(() => mockScore(few, scoring, null)).toThrow()
  })

  it('báo cáo không đổi theo thời gian, ngày khớp khối Mốc sắp tới', async () => {
    const { items } = (await call('GET', '/api/me/milestones').json()).data
    const milestone = items.find((m: { analysisId: string }) => m.analysisId === 'a-demo-1')
    const before = await detail('a-demo-1')
    if (before.status !== 'COMPLETED') throw new Error('a-demo-1')
    expect(before.report.event.effectiveAt).toBe(milestone.date)
    expect(before.report.watchlist[0].date).toBe(milestone.date)
    expect(await detail('a-demo-1', demo, NOW + 30 * DAY)).toEqual(before)
    expect(await detail('sys-h-1', demo, NOW + 60_000)).toEqual(await detail('sys-h-1'))
  })
})

describe('GET /api/analyses/{id}', () => {
  it('cần đăng nhập; phân tích của người khác và mã sai trả 404 giống hệt nhau', async () => {
    expect(call('GET', '/api/analyses/a-demo-1', null).status).toBe(401)
    const foreign = call('GET', '/api/analyses/a-demo-1', other)
    const missing = call('GET', '/api/analyses/khong-co', other)
    expect(foreign.status).toBe(404)
    expect(await foreign.json()).toEqual(await missing.json())
  })

  it('phân tích hệ thống: tài khoản nào cũng mở được', async () => {
    expect(await detail('sys-h-1', other)).toMatchObject({ origin: 'SYSTEM', status: 'COMPLETED' })
    expect(await detail('a-demo-1')).toMatchObject({ origin: 'USER' })
  })

  it('bài mới gửi: chờ, qua đủ 5 bước, rồi có báo cáo', async () => {
    const id = await submit('https://example.com/news/us-tariffs-on-chips')
    const steps = new Set<string | null>()
    for (let t = 0; t < MOCK_PROCESSING_MS; t += 200) {
      const item = await detail(id, other, NOW + t)
      if (item.status !== 'PROCESSING') throw new Error(`${t}: ${item.status}`)
      steps.add(item.step)
    }
    expect([...steps]).toEqual([null, 'READ', 'EXTRACT', 'PROPAGATE', 'WRITE', 'VERIFY'])
    const done = await detail(id, other, NOW + MOCK_PROCESSING_MS)
    expect(done).toMatchObject({ status: 'COMPLETED', family: 'TRADE' })
    expect(done).not.toHaveProperty('readyAt')
    expect(done).not.toHaveProperty('failure')
  })

  it('lỗi: có lý do, không có báo cáo', async () => {
    const failed = await detail('a-demo-2')
    expect(failed).toMatchObject({ status: 'FAILED', failure: 'FETCH_FAILED' })
    expect(failed).not.toHaveProperty('report')
    const id = await submit('https://example.com/fail-internal')
    expect(await detail(id, other, NOW + MOCK_PROCESSING_MS)).toMatchObject({ failure: 'INTERNAL' })
  })

  it('cờ report trong bfn.mock.fail trả 503', () => {
    localStorage.setItem('bfn.mock.fail', 'report')
    expect(call('GET', '/api/analyses/a-demo-1').status).toBe(503)
    expect(call('GET', '/api/me/analyses').status).toBe(200)
  })
})
