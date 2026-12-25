import { afterEach, describe, expect, it } from 'vitest'
import type { AnalysisDetail } from '@/types/analysis.types'
import type { LedgerEntry, LedgerPage, LedgerSummary } from '@/types/ledger.types'
import { handleLedgerRequest, ledgerEntries, summarize } from './ledgerMock'
import { handleMockRequest } from './mockApi'

const TODAY = '2026-12-25'
afterEach(() => localStorage.clear())

const call = (path: string) => handleLedgerRequest('GET', new URL(path, 'http://mock.local'))!
const data = async <T>(path: string) => (await call(path).json()).data as T
const page = (query: string) => data<LedgerPage>(`/api/ledger?${query}`)
const scored = () =>
  ledgerEntries.flatMap((e) =>
    e.scoring.state === 'SCORED' ? [{ ...e.scoring, baseline: e.baseline }] : [],
  )

/** Ngày thứ n từ thứ Hai tới thứ Sáu kể sau `date`, tính riêng với mock. */
function session(date: string, n: number) {
  let time = Date.parse(date)
  for (let found = 0; found < n;) {
    time += 86_400_000
    if (![0, 6].includes(new Date(time).getUTCDay())) found++
  }
  return new Date(time).toISOString().slice(0, 10)
}

describe('24 bài mẫu', () => {
  it('đủ ba trạng thái, bốn lý do, ba họ; mã và giờ khóa không trùng', () => {
    expect(ledgerEntries).toHaveLength(24)
    expect(new Set(ledgerEntries.map((e) => e.analysisId)).size).toBe(24)
    expect(new Set(ledgerEntries.map((e) => e.lockedAt)).size).toBe(24)
    expect(new Set(ledgerEntries.map((e) => e.scoring.state))).toEqual(
      new Set(['SCORED', 'PENDING', 'NOT_SCORED']),
    )
    expect(
      ledgerEntries.flatMap((e) => (e.scoring.state === 'NOT_SCORED' ? [e.scoring.reason] : [])),
    ).toEqual(['LOCKED_LATE', 'ANNOUNCED_DATE_MISSING', 'PRICE_DATA_MISSING', 'TOO_FEW_COMPANIES'])
    expect(new Set(ledgerEntries.map((e) => e.family)).size).toBe(3)
    for (const e of ledgerEntries) expect(e.title).toMatch(/^Sự kiện mẫu \d+: /)
  })

  it('đã chấm thì ngày chấm đã qua, chờ chấm thì chưa tới; đều là phiên thứ năm', () => {
    for (const e of ledgerEntries) {
      if (e.scoring.state === 'NOT_SCORED') continue
      const expected = session(e.announcedAt!, 5)
      if (e.scoring.state === 'SCORED') {
        expect(e.scoring.scoredAt.slice(0, 10)).toBe(expected)
        expect(expected < TODAY).toBe(true)
      } else {
        expect(e.scoring.expectedAt).toBe(expected)
        expect(expected > TODAY).toBe(true)
      }
    }
  })

  it('chỉ bài LOCKED_LATE khóa sau khi phiên đầu tiên sau công bố đóng cửa', () => {
    for (const e of ledgerEntries) {
      expect(e.lockedAt.slice(0, 10) < TODAY).toBe(true)
      if (!e.announcedAt) {
        expect(e.scoring).toEqual({ state: 'NOT_SCORED', reason: 'ANNOUNCED_DATE_MISSING' })
        continue
      }
      expect(e.lockedAt >= e.announcedAt).toBe(true)
      // Sàn Mỹ đóng cửa 21:00 UTC (giờ mùa đông; mùa hè còn sớm hơn một giờ).
      const close = `${session(e.announcedAt, 1)}T21:00:00Z`
      const late = e.scoring.state === 'NOT_SCORED' && e.scoring.reason === 'LOCKED_LATE'
      expect(e.lockedAt > close).toBe(late)
    }
  })

  it('tổng kết và chuỗi cộng dồn tính từ cùng 24 bài, hai bên cùng sự kiện', () => {
    const summary = summarize(ledgerEntries)
    const comparable = scored().filter((s) => s.baseline)
    expect(summary.scoredEvents).toBe(scored().length)
    expect(summary.pendingEvents).toBe(5)
    expect(summary.notScoredEvents).toBe(4)
    expect(summary.system).toEqual({
      hits: scored().reduce((n, s) => n + s.directionalHits, 0),
      evaluated: scored().reduce((n, s) => n + s.evaluatedCount, 0),
    })
    expect(summary.comparison).toEqual({
      events: comparable.length,
      system: {
        hits: comparable.reduce((n, s) => n + s.directionalHits, 0),
        evaluated: comparable.reduce((n, s) => n + s.evaluatedCount, 0),
      },
      baseline: {
        hits: comparable.reduce((n, s) => n + s.baseline!.hits, 0),
        evaluated: comparable.reduce((n, s) => n + s.baseline!.evaluated, 0),
      },
    })
    expect(summary.comparison!.system.evaluated).toBe(summary.comparison!.baseline.evaluated)
    expect(summary.comparison!.events).toBeLessThan(summary.scoredEvents)
    expect(summary.nextScoringAt).toBe('2026-12-28')
    expect(summary.timeline.at(-1)).toMatchObject(summary.comparison!)
    // Có ngày chấm trùng nhau, nhưng mỗi ngày chỉ một điểm, cũ trước.
    const days = summary.timeline.map((p) => p.date)
    expect(days).toEqual([...new Set(comparable.map((s) => s.scoredAt.slice(0, 10)))].sort())
    expect(days.length).toBeLessThan(comparable.length)
    expect(scored().some((s) => s.baseline && s.directionalHits < s.baseline.hits)).toBe(true)
  })
})

describe('endpoint', () => {
  it('mới khóa trước, 20 dòng mỗi trang, lọc theo trạng thái và họ', async () => {
    const first = await page('limit=20')
    const second = await page(`limit=20&cursor=${first.nextCursor}`)
    const all = [...first.items, ...second.items]
    expect(first.items).toHaveLength(20)
    expect(second.nextCursor).toBeNull()
    expect(new Set(all.map((e) => e.analysisId)).size).toBe(24)
    expect(all.map((e) => e.lockedAt)).toEqual(
      all
        .map((e) => e.lockedAt)
        .sort()
        .reverse(),
    )
    const filtered = await page('status=PENDING&family=TRADE')
    expect(filtered.items.length).toBeGreaterThan(0)
    for (const e of filtered.items)
      expect([e.scoring.state, e.family]).toEqual(['PENDING', 'TRADE'])
    for (const query of ['status=bad', 'family=OTHER', 'cursor=bad', 'limit=0', 'limit=101'])
      expect(call(`/api/ledger?${query}`).status).toBe(400)
  })

  it('bài mới chèn vào giữa hai lượt tải không làm lặp hay mất dòng', async () => {
    const first = await page('limit=10')
    const fresh: LedgerEntry = {
      ...ledgerEntries[0],
      analysisId: 'ledger-sample-new',
      lockedAt: '2026-12-24T20:00:00Z',
    }
    ledgerEntries.unshift(fresh)
    try {
      const seen = first.items.map((e) => e.analysisId)
      for (let cursor = first.nextCursor; cursor;) {
        const next = await page(`limit=10&cursor=${cursor}`)
        seen.push(...next.items.map((e) => e.analysisId))
        cursor = next.nextCursor
      }
      expect(seen).toHaveLength(24)
      expect(new Set(seen).size).toBe(24)
      expect(seen).not.toContain(fresh.analysisId)
      expect((await page('limit=1')).items[0].analysisId).toBe(fresh.analysisId)
    } finally {
      ledgerEntries.splice(ledgerEntries.indexOf(fresh), 1)
    }
  })

  it('các cờ empty, unscored, few và lỗi riêng từng phần', async () => {
    const summary = () => data<LedgerSummary>('/api/ledger/summary')

    localStorage.setItem('bfn.mock.ledger', 'empty')
    expect(await summary()).toMatchObject({ scoredEvents: 0, pendingEvents: 0, comparison: null })
    expect((await page('')).items).toEqual([])

    localStorage.setItem('bfn.mock.ledger', 'unscored')
    expect(await summary()).toMatchObject({
      scoredEvents: 0,
      comparison: null,
      nextScoringAt: '2026-12-28',
      timeline: [],
    })
    expect((await page('')).items).toHaveLength(9)

    localStorage.setItem('bfn.mock.ledger', 'few')
    const few = await summary()
    expect(few.scoredEvents).toBe(4)
    expect(few.comparison?.events).toBe(3)

    localStorage.setItem('bfn.mock.fail', 'ledger-summary')
    expect(call('/api/ledger/summary').status).toBe(503)
    expect(call('/api/ledger').status).toBe(200)
    localStorage.setItem('bfn.mock.fail', 'ledger-page')
    expect(call('/api/ledger').status).toBe(503)
    expect(call('/api/ledger/summary').status).toBe(200)
    // Tên 'ledger' là của khối ở Tổng quan, không chạm trang này.
    localStorage.setItem('bfn.mock.fail', 'ledger')
    expect(call('/api/ledger').status).toBe(200)
  })

  it('không nhận đường dẫn khác', () => {
    expect(handleLedgerRequest('POST', new URL('http://m/api/ledger'))).toBeNull()
    expect(handleLedgerRequest('POST', new URL('http://m/api/ledger/ledger-sample-1'))).toBeNull()
    expect(handleLedgerRequest('GET', new URL('http://m/api/ledger/a/b'))).toBeNull()
  })
})

describe('một bài trong sổ', () => {
  type Detail = Extract<AnalysisDetail, { status: 'COMPLETED' }>
  const one = (id: string) => data<Detail>(`/api/ledger/${id}`)
  const companyRows = (item: Detail) =>
    [
      ...item.report.ranking!.adverse.map((row) => ({ ...row, sign: -1 })),
      ...item.report.ranking!.beneficial.map((row) => ({ ...row, sign: 1 })),
    ].filter((row) => row.kind === 'COMPANY')

  it('cả 24 bài mở được, khớp danh sách; không cần token', async () => {
    for (const entry of ledgerEntries) {
      const response = handleMockRequest(`/api/ledger/${entry.analysisId}`)
      expect(response.status).toBe(200)
      const item = (await response.json()).data as Detail
      expect(item).toMatchObject({
        id: entry.analysisId,
        title: entry.title,
        family: entry.family,
        origin: 'SYSTEM',
        status: 'COMPLETED',
        completedAt: entry.lockedAt,
        scoring: entry.scoring,
      })
      expect(item.report.event.announcedAt).toBe(entry.announcedAt)
      expect(item.report.ranking).not.toBeNull()
      expect(item.score === null).toBe(entry.scoring.state !== 'SCORED')
    }
  })

  it('số đúng chiều ở trang một bài cộng lại đúng tổng kết', async () => {
    let system = 0
    let baseline = 0
    for (const entry of ledgerEntries) {
      if (entry.scoring.state !== 'SCORED') continue
      const item = await one(entry.analysisId)
      const score = item.score!
      const rows = companyRows(item)
      expect(score.scoredAt).toBe(entry.scoring.scoredAt)
      expect(score.window).toEqual({ from: -1, to: 3 })
      expect(score.baseline).toEqual(entry.baseline)
      expect(score.companies).toHaveLength(entry.scoring.evaluatedCount)
      expect(score.companies.filter((c) => c.hit)).toHaveLength(entry.scoring.directionalHits)
      for (const { exposureId, abnormalReturnPct, hit } of score.companies) {
        const row = rows.find((r) => r.id === exposureId)!
        // Đúng chiều: chênh lệch cùng dấu với chiều dự kiến.
        expect(Math.sign(abnormalReturnPct)).toBe(hit ? row.sign : -row.sign)
      }
      // Theo thứ hạng trong báo cáo: điểm giảm dần.
      const ranks = score.companies.map((c) => rows.find((r) => r.id === c.exposureId)!.score)
      expect(ranks).toEqual([...ranks].sort((a, b) => b - a))
      if (score.baseline) {
        system += score.companies.filter((c) => c.hit).length
        baseline += score.baseline.hits
      }
    }
    const summary = summarize(ledgerEntries)
    expect([system, summary.comparison!.system.evaluated]).toEqual([73, 123])
    expect([baseline, summary.comparison!.baseline.evaluated]).toEqual([66, 123])
  })

  it('mã lạ, bài người dùng dán, bài hệ thống ngoài sổ: cùng một 404', async () => {
    const answers = await Promise.all(
      ['khong-co', 'a-demo-1', 'a-demo-5', 'sys-h-1', 'ledger-sample-25'].map(async (id) => {
        const response = call(`/api/ledger/${id}`)
        return [response.status, await response.json()]
      }),
    )
    for (const answer of answers) expect(answer).toEqual(answers[0])
    expect(answers[0]).toMatchObject([404, { error: { code: 'NOT_FOUND' } }])
  })

  it('tôn trọng cờ dữ liệu và cờ lỗi report', () => {
    localStorage.setItem('bfn.mock.ledger', 'empty')
    expect(call('/api/ledger/ledger-sample-1').status).toBe(404)
    localStorage.removeItem('bfn.mock.ledger')
    localStorage.setItem('bfn.mock.fail', 'report')
    expect(call('/api/ledger/ledger-sample-1').status).toBe(503)
    expect(call('/api/ledger/summary').status).toBe(200)
  })
})
