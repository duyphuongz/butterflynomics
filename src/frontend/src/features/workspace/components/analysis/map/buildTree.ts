import type { RelationType } from '@/types/analysis.types'
import { compareNodes, edgeKey, type MapNode, type MapRow } from './buildMap'

export type TreeItem = {
  /** Duy nhất trong cả cây: cùng một nút có thể nằm ở nhiều nhánh. */
  id: string
  node: MapNode
  /** Quan hệ với cha; gốc không có. */
  relation?: RelationType
  children: TreeItem[]
}

/**
 * Cây cha con dựng thẳng từ các đường đi: mỗi đường đi là một nhánh, phần đầu trùng thì gộp.
 * Không duyệt đồ thị đã gộp, nên dữ liệu có vòng vẫn hữu hạn và không sinh đường đi mới.
 */
export function buildTree(rows: MapRow[], nodes: MapNode[]): TreeItem[] {
  const byName = new Map(nodes.map((node) => [node.name, node]))
  const roots: TreeItem[] = []
  for (const { exposure } of rows) {
    const [first] = exposure.path
    if (!first) continue
    const root = byName.get(first.from)
    if (!root) continue
    let parent = roots.find((item) => item.node === root)
    if (!parent)
      roots.push((parent = { id: JSON.stringify([first.from]), node: root, children: [] }))
    for (const hop of exposure.path) {
      const id: string = parent.id + edgeKey(hop)
      let child: TreeItem | undefined = parent.children.find((item) => item.id === id)
      if (!child) {
        child = { id, node: byName.get(hop.to)!, relation: hop.relation, children: [] }
        parent.children.push(child)
      }
      parent = child
    }
  }
  const sort = (items: TreeItem[]) => {
    items.sort((a, b) => compareNodes(a.node, b.node))
    items.forEach((item) => sort(item.children))
  }
  sort(roots)
  return roots
}
