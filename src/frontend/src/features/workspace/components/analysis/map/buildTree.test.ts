import { describe, expect, it } from 'vitest'
import type { Exposure } from '@/types/analysis.types'
import { buildMap, mapRows } from './buildMap'
import { buildTree, type TreeItem } from './buildTree'
import { RANKED, testReport } from './testReport'

const names = (items: TreeItem[]) => items.map((item) => item.node.name)

describe('cây của dạng danh sách', () => {
  it.each(RANKED)('có đủ mọi đường đi của %s', async (id) => {
    const data = await testReport(id)
    const rows = mapRows(data)
    const tree = buildTree(rows, buildMap(data).nodes)
    for (const { exposure } of rows) {
      let level = tree.filter((item) => item.node.name === exposure.path[0].from)
      expect(level).toHaveLength(1)
      for (const hop of exposure.path) {
        const next = level[0].children.filter(
          (item) => item.node.name === hop.to && item.relation === hop.relation,
        )
        expect(next).toHaveLength(1)
        level = next
      }
      expect(level[0].node.exposure?.id).toBe(exposure.id)
    }
  })

  it('đặt công ty dưới đúng cha, không theo thứ tự cột', async () => {
    const data = await testReport('a-demo-4')
    const [root] = buildTree(mapRows(data), buildMap(data).nodes)
    const direct = root.children[0].children
    expect(names(direct).slice(0, 2)).toEqual(['Công ty A', 'Thiết kế chip'])
    expect(names(direct[0].children)).toEqual(['Công ty D', 'Công ty E', 'Công ty F', 'Công ty G'])
    expect(direct[1].children).toEqual([])
    // Bất lợi trước, hưởng lợi sau.
    expect(names(direct).slice(-3)).toEqual(['Công ty H', 'Công ty I', 'Công ty K'])
  })

  it('lặp nút nhiều cha ở từng nhánh và không treo khi có vòng', async () => {
    const data = await testReport('a-demo-1')
    const base = data.ranking!.adverse[0]
    const row = (name: string, hops: string[]): Exposure => ({
      ...base,
      id: name,
      name,
      path: hops.slice(1).map((to, i) => ({
        from: hops[i],
        to,
        relation: 'SUPPLIES',
        citationId: 'c1',
      })),
    })
    data.ranking = {
      adverse: [
        row('X', ['P', 'A', 'X']),
        row('X', ['P', 'B', 'X']),
        row('A', ['P', 'A', 'P', 'A']),
      ],
      beneficial: [],
    }
    const [root] = buildTree(mapRows(data), buildMap(data).nodes)
    const [a, b] = ['A', 'B'].map((name) => root.children.find((item) => item.node.name === name)!)
    expect(names(a.children).sort()).toEqual(['P', 'X'])
    expect(names(b.children)).toEqual(['X'])
    expect(new Set([a.id, b.id, ...a.children.map((c) => c.id)]).size).toBe(4)
  })
})
