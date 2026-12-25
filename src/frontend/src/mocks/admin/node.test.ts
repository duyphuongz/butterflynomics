import { expect, it } from 'vitest'
import { adminData } from './data'
import { nodeFor, searchNodes } from './node'
import { runFor } from './run'

it('đối chiếu từng đối tượng với hai đầu quan hệ và các bài hệ thống thật sự nhắc tới nó', () => {
  const data = adminData('alerts')
  const index = new Map<string, { id: string; createdAt: string }[]>()
  for (const run of data.runs) {
    const content = runFor(data, run.id)!.content
    if (!content) continue
    expect(run.origin).toBe('SYSTEM')
    const ids = new Set([
      ...content.topNodes.map((n) => n.id),
      ...content.links.map((l) => l.node?.id),
    ])
    for (const id of ids) {
      if (!id) continue
      if (!index.has(id)) index.set(id, [])
      index.get(id)!.push({ id: run.id, createdAt: run.createdAt })
    }
  }
  data.runs.find((r) => r.origin === 'USER')!.content = data.runs.find((r) => r.content)!.content
  const nodes = new Map(data.records.map((n) => [n.id, nodeFor(data, n.id)!]))
  expect(nodes.get('cong-ty-c')!.analyses).toHaveLength(10)
  for (const node of nodes.values()) {
    expect(node.analyses).toEqual((index.get(node.id) ?? []).slice(0, 10))
    const revenue = node.edges.filter((e) => e.direction === 'OUT' && e.type === 'REVENUE_FROM')
    if (revenue.length)
      expect(node.revenueShare).toBeCloseTo(revenue.reduce((sum, e) => sum + (e.weight ?? 0), 0))
    else expect(node.revenueShare).toBeNull()
    for (const edge of node.edges) {
      const mirror = nodes.get(edge.other.id)!.edges.find((e) => e.id === edge.id)!
      expect(mirror.other.id).toBe(node.id)
      expect(mirror.direction).not.toBe(edge.direction)
    }
  }
})

it('tìm cả đ và dấu tổ hợp, ưu tiên đầu tên, giới hạn mười kết quả', () => {
  const data = adminData('alerts')
  const ids = (query: string) => searchNodes(data, query).map((n) => n.id)
  expect(ids('  LINH kiEn DIEn TU ')).toEqual(['linh-kien'])
  expect(ids('ĐIỆN'.normalize('NFD'))).toEqual(['linh-kien', 'lap-rap'])
  expect(ids('ctYH')).toEqual(['cong-ty-h'])
  expect(ids('cong ty')).toHaveLength(10)
  expect(ids('  ')).toEqual([])
  expect(ids('không tồn tại')).toEqual([])
  data.records.at(-1)!.name = 'Điện tử'
  expect(ids('dien')[0]).toBe(data.records.at(-1)!.id)
})
