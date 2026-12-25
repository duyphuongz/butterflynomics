import { expect, it } from 'vitest'
import { adminData } from './data'
import { graphFor, graphSummary } from './graph'
import { graphNodes, ref } from './graphRecords'
import { metricsFor, period } from './metrics'
import { runFor } from './run'

const data = adminData('alerts')
const graph = graphFor(data)
const outgoing = data.records.flatMap((n) =>
  n.edges.filter((e) => e.direction === 'OUT').map((edge) => ({ from: ref(n), edge })),
)

it('khớp các nhóm với dữ liệu gốc và thẻ Đồ thị ở mọi kỳ', () => {
  expect(graph.nodesByKind.map((r) => [r.kind, r.count])).toEqual([
    ['COMPANY', 80],
    ['PRODUCT', 46],
    ['COUNTRY', 31],
    ['INDUSTRY', 24],
    ['POLICY', 10],
    ['EVENT', 9],
  ])
  expect(graph.nodesByKind.reduce((n, r) => n + r.count, 0)).toBe(graph.nodes)
  expect(graph.coverage.map((r) => [r.complete, r.total])).toEqual([
    [17, 18],
    [14, 15],
    [12, 15],
    [11, 12],
    [9, 10],
    [8, 10],
  ])
  expect(graph.coverage.reduce((n, r) => n + r.total, 0)).toBe(graph.companies.total)
  expect(graph.coverage.reduce((n, r) => n + r.complete, 0)).toBe(graph.companies.complete)
  expect(graph.edgesByType.map((r) => [r.type, r.xbrl, r.llm, r.manual])).toEqual([
    ['REVENUE_FROM', 270, 0, 42],
    ['SOURCES_FROM', 0, 148, 0],
    ['PRODUCES', 0, 84, 37],
    ['SUPPLIES', 0, 90, 6],
    ['IN_INDUSTRY', 0, 0, 80],
    ['DEBT_SENSITIVITY', 78, 0, 0],
    ['TARGETS', 0, 57, 0],
  ])
  expect(graph.edgesByType.reduce((s, r) => s + r.llm + r.manual + r.xbrl, 0)).toBe(graph.edges)
  for (const range of ['24h', '7d', '30d'] as const)
    expect(graph).toMatchObject(metricsFor(data, range).graph!)
})

it('đủ mã, hai chiều, ngày công bố và bằng chứng minh họa cho cả 892 quan hệ', () => {
  const byId = new Map(data.records.map((n) => [n.id, n]))
  expect(byId.size).toBe(200)
  expect(data.records.every((n) => n.edges.length > 0)).toBe(true)
  expect(outgoing).toHaveLength(892)
  expect(new Set(outgoing.map(({ edge }) => edge.id)).size).toBe(892)
  expect(data.records.flatMap((n) => n.edges)).toHaveLength(1784)
  for (const { from, edge } of outgoing) {
    const other = byId.get(edge.other.id)!
    expect(ref(other)).toEqual(edge.other)
    expect(other.edges.find((e) => e.id === edge.id)).toEqual({
      ...edge,
      other: from,
      direction: 'IN',
    })
    expect(edge.knownAt).toBe('2026-02-14')
    expect(edge.validFrom).toBe('2025-01-01')
    expect(edge.evidence.quote).toContain('minh họa')
    expect(edge.evidence.document).toBeTruthy()
    expect(edge.confidence !== null).toBe(edge.extractor === 'LLM')
  }
  for (const n of Object.values(graphNodes)) expect(ref(byId.get(n.id)!)).toEqual(n)
  expect(
    outgoing
      .filter(({ from, edge }) => from.id in graphNodes && edge.other.id in graphNodes)
      .map(({ from, edge: e }) => [
        from.id,
        e.other.id,
        e.type,
        e.weight,
        e.extractor,
        e.confidence,
      ]),
  ).toEqual([
    ['cong-ty-c', 'my', 'REVENUE_FROM', 0.61, 'XBRL', null],
    ['cong-ty-c', 'trung-quoc', 'REVENUE_FROM', 0.27, 'XBRL', null],
    ['cong-ty-c', 'chau-au', 'REVENUE_FROM', 0.16, 'MANUAL', null],
    ['cong-ty-c', 'linh-kien', 'SOURCES_FROM', 0.38, 'LLM', 0.58],
    ['cong-ty-c', 'lap-rap', 'IN_INDUSTRY', null, 'MANUAL', null],
    ['cong-ty-h', 'linh-kien', 'PRODUCES', 0.7, 'LLM', 0.52],
    ['cong-ty-h', 'cong-ty-c', 'SUPPLIES', 0.12, 'LLM', 0.55],
    ['cong-ty-h', 'my', 'REVENUE_FROM', 0.83, 'XBRL', null],
  ])
})

it('chỉ tính điểm LLM, chọn đúng mười quan hệ và giữ thứ tự khi bằng điểm', () => {
  const scored = outgoing.flatMap(({ from, edge: e }) =>
    e.confidence === null ? [] : [{ from, to: e.other, type: e.type, confidence: e.confidence }],
  )
  expect(scored).toHaveLength(graph.edgesByType.reduce((n, e) => n + e.llm, 0))
  expect(graph.confidence.map((r) => r.count)).toEqual([91, 142, 87, 41, 18])
  expect(graph.confidence.reduce((n, r) => n + r.count, 0)).toBe(scored.length)
  for (const { from, to, count } of graph.confidence)
    expect(scored.filter((e) => e.confidence >= from && e.confidence < to)).toHaveLength(count)
  expect(graph.weakest).toEqual(scored.sort((a, b) => a.confidence - b.confidence).slice(0, 10))
  expect(graphFor(adminData('alerts')).weakest).toEqual(graph.weakest)
})

it.each(['alerts', 'healthy', 'no-budget'] as const)(
  'cộng theo công ty và kiểm tra từ từng trọng số trong %s',
  (scenario) => {
    const source = adminData(scenario)
    const healthy = scenario === 'healthy'
    let covered = 0
    for (const n of source.records.filter((n) => n.kind === 'COMPANY')) {
      const rows = n.edges.filter((e) => e.type === 'REVENUE_FROM' && e.direction === 'OUT')
      if (!rows.length) {
        expect(n.revenueShare).toBeNull()
        continue
      }
      covered++
      const sum = rows.reduce((s, e) => s + e.weight!, 0)
      expect(sum).toBeCloseTo(n.revenueShare!)
      if (n.id === 'cong-ty-c') expect(sum).toBeCloseTo(healthy ? 1 : 1.04)
      else expect(sum).toBeLessThanOrEqual(1)
    }
    expect(covered).toBe(71)
    const checks = graphFor(source).checks
    expect(checks.map((c) => c.count)).toEqual([0, 0, healthy ? 0 : 1, 0])
    expect(checks[2].nodes).toEqual(healthy ? [] : [graphNodes['cong-ty-c']])
  },
)
it('đếm theo quan hệ lỗi, mỗi đối tượng chỉ hiện một lần và tối đa năm tên', () => {
  const { records } = adminData('healthy')
  for (const n of records.slice(0, 7)) {
    const out = n.edges.filter((e) => e.direction === 'OUT')
    out[0].knownAt = ''
    out[0].evidence.quote = ''
    out[1].evidence.quote = ''
  }
  records.at(-1)!.edges = []
  const { checks } = graphSummary(records)
  expect(checks.map((c) => [c.count, c.nodes.length])).toEqual([
    [14, 5],
    [7, 5],
    [0, 0],
    [1, 1],
  ])
})
it.each(['alerts', 'healthy'] as const)(
  'đối chiếu tên chưa nối ở từng bài hệ thống trong tuần %s',
  (scenario) => {
    const source = adminData(scenario)
    const missing = graphFor(source).missing
    expect(missing).toEqual([
      { name: 'Công ty K', kind: 'COMPANY', analyses: 6 },
      { name: 'Pin lưu trữ năng lượng', kind: 'PRODUCT', analyses: 4 },
      { name: 'Công ty M', kind: 'COMPANY', analyses: 2 },
    ])
    const week = period(source, '7d')
      .runs.filter((r) => r.origin === 'SYSTEM')
      .map((r) => runFor(source, r.id)!.content!)
    const names = week.map((c) => new Set(c.links.filter((l) => !l.node).map((l) => l.mention)))
    expect(new Set(names.flatMap((s) => [...s]))).toEqual(new Set(missing.map((m) => m.name)))
    for (const m of missing) {
      expect(names.filter((s) => s.has(m.name))).toHaveLength(m.analyses)
      expect(source.records.some((n) => n.name === m.name)).toBe(false)
    }
    const content = source.runs[0].content!
    content.links = [...content.links, ...content.links]
    source.runs.find((r) => r.origin === 'USER')!.content = content
    expect(graphFor(source).missing).toEqual(missing)
  },
)
