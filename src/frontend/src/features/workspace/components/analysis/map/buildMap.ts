import type { AnalysisReport, Exposure, PathEdge, RelationType } from '@/types/analysis.types'

export type Direction = 'adverse' | 'beneficial'
export type MapFilter = 'all' | Direction
export type MapRow = { direction: Direction; exposure: Exposure }

export type MapNode = {
  name: string
  depth: number
  exposure?: Exposure
  direction?: Direction
  /** Thứ tự giữa các nút cùng cha. Nút trung gian lấy theo đối tượng đứng đầu đi qua nó. */
  rank: { side: 0 | 1; score: number }
}
export type MapEdge = {
  key: string
  from: string
  to: string
  relation: RelationType
  citationIds: string[]
}
export type MapGraph = { nodes: MapNode[]; edges: MapEdge[] }

export const edgeKey = ({ from, to, relation }: Pick<PathEdge, 'from' | 'to' | 'relation'>) =>
  JSON.stringify([from, to, relation])

export function mapRows(report: AnalysisReport, filter: MapFilter = 'all'): MapRow[] {
  return (['adverse', 'beneficial'] as const)
    .filter((direction) => filter === 'all' || filter === direction)
    .flatMap((direction) =>
      (report.ranking?.[direction] ?? []).map((exposure) => ({ direction, exposure })),
    )
}

/** Bất lợi trước, rồi điểm giảm dần. */
export function compareNodes(a: MapNode, b: MapNode) {
  return (
    a.rank.side - b.rank.side || b.rank.score - a.rank.score || a.name.localeCompare(b.name, 'vi')
  )
}

/** Gộp theo tên và theo bộ ba chặng; độ sâu nhỏ nhất trong các đường đi được giữ ổn định. */
export function buildMap(report: AnalysisReport): MapGraph {
  const nodes = new Map<string, MapNode>()
  const edges = new Map<string, MapEdge>()
  const rows = mapRows(report)
  for (const { direction, exposure } of rows) {
    const rank = { side: direction === 'adverse' ? 0 : 1, score: exposure.score } as const
    for (const [index, hop] of exposure.path.entries()) {
      for (const [name, depth] of [
        [hop.from, index],
        [hop.to, index + 1],
      ] as const) {
        const node = nodes.get(name)
        if (!node) nodes.set(name, { name, depth, rank })
        else {
          node.depth = Math.min(node.depth, depth)
          if (
            rank.side < node.rank.side ||
            (rank.side === node.rank.side && rank.score > node.rank.score)
          )
            node.rank = rank
        }
      }
      const key = edgeKey(hop)
      const edge = edges.get(key)
      if (!edge) {
        const { from, to, relation, citationId } = hop
        edges.set(key, { key, from, to, relation, citationIds: [citationId] })
      } else if (!edge.citationIds.includes(hop.citationId)) edge.citationIds.push(hop.citationId)
    }
  }
  // Gán sau cùng: đối tượng trong bảng xếp hạng dùng điểm và hướng của chính nó.
  for (const { direction, exposure } of rows) {
    const node = nodes.get(exposure.name)
    if (node)
      Object.assign(node, {
        exposure,
        direction,
        rank: { side: direction === 'adverse' ? 0 : 1, score: exposure.score },
      })
  }
  return {
    nodes: [...nodes.values()].sort((a, b) => a.depth - b.depth || compareNodes(a, b)),
    edges: [...edges.values()],
  }
}

/** Chỉ giữ chặng nằm trên đường đi của các dòng đang lọc; trích dẫn của chặng giữ đủ. */
export function filterMap(graph: MapGraph, rows: MapRow[]): MapGraph {
  const keys = new Set(rows.flatMap((row) => row.exposure.path.map(edgeKey)))
  const edges = graph.edges.filter((edge) => keys.has(edge.key))
  const names = new Set(edges.flatMap((edge) => [edge.from, edge.to]))
  return { nodes: graph.nodes.filter((node) => names.has(node.name)), edges }
}

/** Mã các chặng dẫn tới một nút, xếp theo thứ tự đi từ chính sách. */
export function pathKeys(rows: MapRow[], name: string) {
  const found = new Map<string, number>()
  for (const { exposure } of rows) {
    const end = exposure.path.findIndex((hop) => hop.to === name)
    exposure.path.slice(0, end + 1).forEach((hop, index) => {
      const key = edgeKey(hop)
      found.set(key, Math.min(index, found.get(key) ?? index))
    })
  }
  return [...found].sort((a, b) => a[1] - b[1]).map(([key]) => key)
}
