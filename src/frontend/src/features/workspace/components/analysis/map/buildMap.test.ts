import { describe, expect, it } from 'vitest'
import type { Exposure } from '@/types/analysis.types'
import { buildMap, filterMap, mapRows, pathKeys } from './buildMap'
import { RANKED, testReport } from './testReport'

describe('gộp bản đồ', () => {
  it.each(RANKED)('giữ mọi chặng và trích dẫn trong %s', async (id) => {
    const data = await testReport(id)
    const map = buildMap(data)
    for (const { exposure } of mapRows(data))
      for (const hop of exposure.path) {
        expect(map.nodes.some((n) => n.name === hop.from)).toBe(true)
        expect(map.nodes.some((n) => n.name === hop.to)).toBe(true)
        expect(
          map.edges.find(
            (e) => e.from === hop.from && e.to === hop.to && e.relation === hop.relation,
          )?.citationIds,
        ).toContain(hop.citationId)
      }
    expect(buildMap(data)).toEqual(map)
  })

  it('gộp chặng và trích dẫn, giữ độ sâu nhỏ nhất khi có vòng', async () => {
    const data = await testReport('a-demo-1')
    const original = data.ranking!.adverse[0]
    const row: Exposure = {
      ...original,
      name: 'B',
      path: [
        { from: 'P', to: 'A', relation: 'TARGETS', citationId: '1' },
        { from: 'A', to: 'P', relation: 'TARGETS', citationId: '2' },
        { from: 'P', to: 'A', relation: 'TARGETS', citationId: '3' },
        { from: 'A', to: 'B', relation: 'TARGETS', citationId: '4' },
      ],
    }
    data.ranking = { adverse: [row], beneficial: [] }
    const map = buildMap(data)
    expect(map.nodes.find((n) => n.name === 'A')?.depth).toBe(1)
    expect(map.nodes.find((n) => n.name === 'P')?.depth).toBe(0)
    expect(map.edges.find((e) => e.from === 'P' && e.to === 'A')?.citationIds).toEqual(['1', '3'])
  })

  it('lọc theo đường đi của nhóm, không kéo theo chặng của nhóm kia', async () => {
    const data = await testReport('a-demo-1')
    const graph = filterMap(buildMap(data), mapRows(data, 'beneficial'))
    expect(graph.edges.map((edge) => edge.relation)).toEqual(['TARGETS', 'PRODUCES', 'PRODUCES'])
    expect(graph.nodes.map((node) => node.name)).not.toContain('Công ty A')
    const none = await testReport('a-demo-3')
    expect(filterMap(buildMap(none), mapRows(none, 'beneficial'))).toEqual({
      nodes: [],
      edges: [],
    })
  })

  it('đường tới một nút đi từ chính sách theo đúng thứ tự', async () => {
    const data = await testReport('a-demo-4')
    const graph = buildMap(data)
    const hops = pathKeys(mapRows(data), 'Công ty D').map((key) =>
      graph.edges.find((edge) => edge.key === key)!,
    )
    expect(hops.map((hop) => hop.to)).toEqual([
      'Chip tính toán tiên tiến',
      'Công ty A',
      'Công ty D',
    ])
  })
})
