import { beforeEach, describe, expect, it } from 'vitest'
import type { AnalysisDetail, AnalysisReport, Exposure } from '@/types/analysis.types'
import type { ScenarioOptions, ScenarioRequest } from '@/types/scenario.types'
import { DEMO_ACCOUNT } from './demoAccount'
import { handleMockFetch, handleMockRequest } from './mockApi'
import { scenarioOptions, scoreScenario } from './scenarioMock'

let token = ''

beforeEach(async () => {
  const response = handleMockRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(DEMO_ACCOUNT),
  })
  token = (await response.json()).data.accessToken
})

async function call(path: string, body?: unknown, auth = true) {
  const response = await handleMockFetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: auth ? { Authorization: `Bearer ${token}` } : {},
  })
  const text = await response.text()
  const json = text ? JSON.parse(text) : null
  return { status: response.status, data: json?.data, code: json?.error?.code as string }
}

const reportOf = async (id: string): Promise<AnalysisReport> => {
  const { data } = await call(`/api/analyses/${id}`)
  return (data as Extract<AnalysisDetail, { status: 'COMPLETED' }>).report
}
const rows = (report: AnalysisReport): Exposure[] => [
  ...report.ranking!.adverse,
  ...report.ranking!.beneficial,
]
const original = (report: AnalysisReport): ScenarioRequest => {
  const options = scenarioOptions(report)
  return {
    magnitude: options.magnitude?.base ?? null,
    targetIds: options.targets.map((t) => t.id),
    exemptIndustryIds: [],
  }
}
/** Mọi tập con khác rỗng, để thử mọi cách bỏ đối tượng. */
const subsets = (ids: string[]) =>
  Array.from({ length: 2 ** ids.length - 1 }, (_, i) =>
    ids.filter((_, bit) => (i + 1) & (1 << bit)),
  )

const SAMPLES = ['a-demo-1', 'a-demo-3', 'a-demo-4', 'a-demo-5']

describe('tính theo cách A', () => {
  it('không chỉnh gì thì trả đúng điểm gốc', async () => {
    for (const id of SAMPLES) {
      const report = await reportOf(id)
      expect(scoreScenario(report, original(report))).toEqual(
        rows(report).map((row) => ({ exposureId: row.id, score: row.score })),
      )
    }
  })

  it('mức độ nhân mọi điểm cùng tỉ lệ, điểm được vượt 1', async () => {
    const report = await reportOf('a-demo-1')
    const scores = scoreScenario(report, { ...original(report), magnitude: 60 })
    scores.forEach(({ score }, i) => expect(score).toBeCloseTo(rows(report)[i].score * 2.4, 10))
    expect(scores[0].score).toBeCloseTo(2.4, 10)
  })

  it('bỏ đối tượng và miễn trừ không làm điểm của ai tăng', async () => {
    for (const id of SAMPLES) {
      const report = await reportOf(id)
      const { targets, industries } = scenarioOptions(report)
      for (const targetIds of subsets(targets.map((t) => t.id))) {
        for (const exemptIndustryIds of [[], ...subsets(industries.map((i) => i.id))]) {
          scoreScenario(report, { ...original(report), targetIds, exemptIndustryIds }).forEach(
            ({ score }, i) => {
              expect(score).toBeGreaterThanOrEqual(0)
              expect(score).toBeLessThanOrEqual(rows(report)[i].score)
            },
          )
        }
      }
    }
  })

  it('bỏ bớt đối tượng làm thứ hạng đổi được', async () => {
    const report = await reportOf('a-demo-1')
    const scores = scoreScenario(report, { ...original(report), targetIds: ['target-2'] })
    const order = (values: number[]) =>
      values.map((_, i) => i).sort((a, b) => values[b] - values[a])
    expect(order(scores.map((s) => s.score))).not.toEqual(order(rows(report).map((r) => r.score)))
  })

  it('ngành được miễn và mọi đường đi qua ngành đó về 0, phần khác giữ nguyên', async () => {
    const report = await reportOf('a-demo-1')
    const [first] = report.ranking!.adverse
    const industry = rows(report).find((row) => row.kind === 'INDUSTRY')!
    // Báo cáo mẫu không có công ty nào đi qua ngành: nối thêm một công ty sau ngành.
    const behind: Exposure = {
      ...first,
      id: 'company-x',
      name: 'Công ty X',
      path: [
        ...industry.path,
        { from: industry.name, to: 'Công ty X', relation: 'SUPPLIES', citationId: 'c1' },
      ],
    }
    report.ranking!.adverse.push(behind)
    const request = { ...original(report), exemptIndustryIds: [industry.id] }
    const scores = new Map(scoreScenario(report, request).map((s) => [s.exposureId, s.score]))
    expect(scores.get(industry.id)).toBe(0)
    expect(scores.get('company-x')).toBe(0)
    for (const row of rows(report).filter((r) => ![industry.id, 'company-x'].includes(r.id))) {
      expect(scores.get(row.id)).toBe(row.score)
    }
  })

  it('đọc mức độ từ báo cáo: có, không có, điểm cơ bản', async () => {
    const trade = await reportOf('a-demo-1')
    expect(scenarioOptions(trade).magnitude).toEqual({
      base: 25,
      min: 0,
      max: 100,
      step: 1,
      unit: 'PERCENT',
    })
    const withText = (magnitude: string | null) =>
      scenarioOptions({ ...trade, event: { ...trade.event, magnitude } }).magnitude
    expect(withText(null)).toBeNull()
    expect(withText('Không đổi')).toBeNull()
    expect(withText('Tăng 50 điểm cơ bản')).toMatchObject({ base: 50, unit: 'BASIS_POINT' })
  })
})

describe('hai endpoint', () => {
  const options = async (id: string) =>
    (await call(`/api/analyses/${id}/scenario-options`)).data as ScenarioOptions

  it('có dữ liệu mẫu cho ba trường hợp', async () => {
    const trade = await options('a-demo-1')
    expect(trade.magnitude?.base).toBe(25)
    expect(trade.targets).toHaveLength(2)
    expect(trade.industries.map((i) => i.id)).toEqual(['industry-1', 'industry-2'])
    const chips = await options('a-demo-4')
    expect(chips.magnitude).toBeNull()
    expect(chips.targets).toHaveLength(2)
    const rate = await options('a-demo-3')
    expect(rate.magnitude).toBeNull()
    expect(rate.targets).toHaveLength(1)
  })

  it('thử giả định không đổi báo cáo gốc và không trừ lượt', async () => {
    const before = [await call('/api/analyses/a-demo-1'), await call('/api/me/quota')]
    const result = await call('/api/analyses/a-demo-1/scenarios', {
      magnitude: 60,
      targetIds: ['target-1'],
      exemptIndustryIds: ['industry-1'],
    })
    expect(result.status).toBe(200)
    expect(result.data.scores).toHaveLength(rows(await reportOf('a-demo-1')).length)
    expect([await call('/api/analyses/a-demo-1'), await call('/api/me/quota')]).toEqual(before)
  })

  it('401 và 404 giống GET phân tích', async () => {
    expect((await call('/api/analyses/a-demo-1/scenario-options', undefined, false)).status).toBe(
      401,
    )
    const missing = await call('/api/analyses/khong-co/scenario-options')
    expect([missing.status, missing.code]).toEqual([404, 'NOT_FOUND'])
    const post = await call('/api/analyses/khong-co/scenarios', {})
    expect([post.status, post.code]).toEqual([404, 'NOT_FOUND'])
  })

  it('409 cho họ Khác và bài chưa xong', async () => {
    for (const id of ['a-demo-6', 'a-demo-2']) {
      const result = await call(`/api/analyses/${id}/scenario-options`)
      expect([result.status, result.code]).toEqual([409, 'SCENARIO_NOT_SUPPORTED'])
    }
  })

  it('400 khi không còn đối tượng, mức độ ngoài khoảng hoặc mã lạ', async () => {
    const valid = {
      magnitude: 25,
      targetIds: ['target-1', 'target-2'],
      exemptIndustryIds: [] as string[],
    }
    const bad = [
      { ...valid, targetIds: [] },
      { ...valid, targetIds: ['target-9'] },
      { ...valid, magnitude: 101 },
      { ...valid, magnitude: -1 },
      { ...valid, magnitude: null },
      { ...valid, magnitude: '25' },
      { ...valid, exemptIndustryIds: ['company-a'] },
      {},
    ]
    for (const body of bad) {
      const result = await call('/api/analyses/a-demo-1/scenarios', body)
      expect([result.status, result.code]).toEqual([400, 'VALIDATION_FAILED'])
    }
    // Bài không nêu mức độ thì không nhận số.
    const chips = await call('/api/analyses/a-demo-4/scenarios', valid)
    expect(chips.status).toBe(400)
  })

  it('cờ lỗi riêng cho từng endpoint', async () => {
    localStorage.setItem('bfn.mock.fail', 'scenario-options')
    expect((await call('/api/analyses/a-demo-1/scenario-options')).status).toBe(503)
    localStorage.setItem('bfn.mock.fail', 'scenario')
    expect((await call('/api/analyses/a-demo-1/scenario-options')).status).toBe(200)
    expect((await call('/api/analyses/a-demo-1/scenarios', {})).status).toBe(503)
  })
})
