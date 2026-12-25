import { describe, expect, it } from 'vitest'
import type { Exposure } from '@/types/analysis.types'
import { buildMap, filterMap, mapRows } from './buildMap'
import { layoutMap, SIZE, type MapLayout } from './layoutMap'
import { RANKED, testReport } from './testReport'

/** 424: khung ở màn 768 khi thanh bên đang mở. */
const widths = [424, 700, 834, 1168]

function check(layout: MapLayout) {
  const { nodes, edges, width, height } = layout
  for (const [i, a] of nodes.entries()) {
    expect(a.x).toBeGreaterThanOrEqual(0)
    expect(a.y).toBeGreaterThanOrEqual(SIZE.header)
    expect(a.x + a.w).toBeLessThanOrEqual(width)
    expect(a.y + a.h).toBeLessThanOrEqual(height)
    for (const b of nodes.slice(i + 1))
      expect(
        a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y,
        `${a.name} chồng ${b.name}`,
      ).toBe(true)
  }
  for (const edge of edges) {
    const from = nodes.find((node) => node.name === edge.from)!
    const to = nodes.find((node) => node.name === edge.to)!
    // Rời mép phải, vào mép trái, theo phương ngang.
    expect(edge.x1).toBe(from.x + from.w)
    expect(edge.x2).toBe(to.x)
    for (const [y, node] of [
      [edge.y1, from],
      [edge.y2, to],
    ] as const) {
      expect(y).toBeGreaterThan(node.y)
      expect(y).toBeLessThan(node.y + node.h)
    }
    const [, y1, , c1y, , c2y, , y2] = edge.d.match(/-?[\d.]+/g)!.map(Number)
    expect([c1y, c2y]).toEqual([y1, y2])
  }
}

describe('bố trí sơ đồ', () => {
  it.each(RANKED)('%s: nút không chồng nhau, đầu đường dính mép nút', async (id) => {
    const data = await testReport(id)
    const graph = buildMap(data)
    for (const width of widths)
      for (const filter of ['all', 'adverse', 'beneficial'] as const) {
        const shown = filterMap(graph, mapRows(data, filter))
        if (!shown.nodes.length) continue
        const layout = layoutMap(shown, width)
        expect(layout.nodes).toHaveLength(shown.nodes.length)
        expect(layout.edges).toHaveLength(shown.edges.length)
        check(layout)
      }
  })

  it('giữ khoảng giữa cột đủ rộng và chiều cao vừa màn 1440×1000', async () => {
    for (const id of RANKED) {
      const { columns, height } = layoutMap(buildMap(await testReport(id)), 812)
      for (const [i, column] of columns.slice(1).entries())
        expect(column.x - columns[i].x - columns[i].w).toBeGreaterThanOrEqual(90)
      expect(height).toBeLessThanOrEqual(640)
    }
  })

  it('khung rộng hơn thì không kéo giãn quá mức, khung hẹp thì rộng hơn khung để cuộn', async () => {
    const three = buildMap(await testReport('a-demo-3'))
    const wide = layoutMap(three, 1168)
    expect(wide.columns[0].x).toBeGreaterThan(SIZE.pad)
    expect(wide.columns[1].x - wide.columns[0].x - wide.columns[0].w).toBeLessThanOrEqual(
      SIZE.maxColumnGap,
    )
    const four = buildMap(await testReport('a-demo-5'))
    expect(layoutMap(four, 424).width).toBeGreaterThan(424)
    expect(layoutMap(four, 700).width).toBe(700)
  })

  it('nút con nằm gần cha, đường cùng cha không cắt nhau', async () => {
    for (const id of RANKED) {
      const { edges } = layoutMap(buildMap(await testReport(id)), 834)
      for (const a of edges)
        for (const b of edges)
          if (a.x1 === b.x1 && a.x2 === b.x2 && a.y1 < b.y1) expect(a.y2).toBeLessThan(b.y2)
    }
  })

  it('đường quay ngược và cùng cột vẫn dính mép nút', async () => {
    const data = await testReport('a-demo-1')
    const row: Exposure = {
      ...data.ranking!.adverse[0],
      name: 'B',
      path: (
        [
          ['P', 'A'],
          ['A', 'P'],
          ['P', 'B'],
          ['B', 'A'],
          ['A', 'B'],
        ] as const
      ).map(([from, to]) => ({ from, to, relation: 'SUPPLIES' as const, citationId: 'c1' })),
    }
    data.ranking = { adverse: [row], beneficial: [] }
    check(layoutMap(buildMap(data), 834))
  })
})
