import { compareNodes, type MapEdge, type MapGraph, type MapNode } from './buildMap'

/** Mọi số đo là px, dùng chung cho SVG và nút HTML nên đầu đường luôn dính mép nút. */
export const SIZE = {
  minWidth: 124,
  maxWidth: 184,
  columnGap: 90,
  minColumnGap: 44,
  maxColumnGap: 160,
  rowGap: 8,
  maxRowGap: 24,
  /** Cột cao nhất thấp hơn mức này thì giãn dòng cho đỡ dồn. */
  comfort: 560,
  header: 40,
  /** Chừa chỗ cho viền focus ở mép khung. */
  pad: 4,
  line: 17,
  /** Bề rộng ước lượng của một ký tự tên nút, lấy dư để chữ không tràn khỏi nút. */
  char: 6.7,
}

export type Box = { x: number; y: number; w: number; h: number }
export type PlacedNode = MapNode & Box
export type PlacedEdge = MapEdge & { x1: number; y1: number; x2: number; y2: number; d: string }
export type MapLayout = {
  width: number
  height: number
  columns: { depth: number; x: number; w: number }[]
  nodes: PlacedNode[]
  edges: PlacedEdge[]
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const total = (values: number[]) => values.reduce((sum, value) => sum + value, 0)

function lineCount(text: string, perLine: number) {
  let lines = 1
  let used = 0
  for (const word of text.split(' ')) {
    const next = used ? used + 1 + word.length : word.length
    if (used && next > perLine) {
      lines += 1
      used = word.length
    } else used = next
  }
  return lines
}

function nodeHeight(node: MapNode, width: number) {
  const lines = lineCount(node.name, Math.floor((width - 18) / SIZE.char))
  return node.exposure ? 12 + lines * SIZE.line + 18 : Math.max(36, 14 + lines * SIZE.line)
}

/** Đẩy xuống cho hết chồng nhau rồi kéo ngược lên cho nằm trong chiều cao. */
function settle(column: PlacedNode[], wanted: (number | undefined)[], height: number, gap: number) {
  let floor = 0
  column.forEach((node, i) => {
    node.y = Math.max(floor, wanted[i] ?? floor)
    floor = node.y + node.h + gap
  })
  let ceiling = height
  for (let i = column.length - 1; i >= 0; i--) {
    const node = column[i]
    node.y = Math.min(node.y, ceiling - node.h)
    ceiling = node.y - gap
  }
}

export function layoutMap({ nodes, edges }: MapGraph, frame: number): MapLayout {
  const depths = [...new Set(nodes.map((node) => node.depth))].sort((a, b) => a - b)
  const count = depths.length
  const inner = frame - 2 * SIZE.pad
  const w = clamp(
    Math.floor((inner - SIZE.columnGap * (count - 1)) / count),
    SIZE.minWidth,
    SIZE.maxWidth,
  )
  const gapX =
    count > 1 ? clamp((inner - count * w) / (count - 1), SIZE.minColumnGap, SIZE.maxColumnGap) : 0
  const content = count * w + Math.max(0, count - 1) * gapX
  const left = SIZE.pad + Math.max(0, (inner - content) / 2)
  const columns = depths.map((depth, i) => ({ depth, x: left + i * (w + gapX), w }))

  const placed = new Map<string, PlacedNode>()
  const order = new Map<string, number>()
  const primary = new Map<string, string>()
  const stacks = columns.map((column) => {
    const group = nodes.filter((node) => node.depth === column.depth)
    for (const node of group) {
      // Cha ở cột gần nhất bên trái, nếu nhiều thì lấy cha đứng cao nhất.
      const parents = edges
        .filter((edge) => edge.to === node.name && placed.has(edge.from))
        .map((edge) => placed.get(edge.from)!)
        .sort((a, b) => b.depth - a.depth || order.get(a.name)! - order.get(b.name)!)
      if (parents.length) primary.set(node.name, parents[0].name)
    }
    const at = (node: MapNode) => order.get(primary.get(node.name) ?? '') ?? -1
    const stack = group
      .sort((a, b) => at(a) - at(b) || compareNodes(a, b))
      .map((node) => ({ ...node, x: column.x, y: 0, w, h: nodeHeight(node, w) }))
    stack.forEach((node, i) => {
      order.set(node.name, i)
      placed.set(node.name, node)
    })
    return stack
  })

  const heights = stacks.map((stack) => total(stack.map((node) => node.h)))
  const anchor = heights.indexOf(Math.max(...heights))
  const rows = stacks[anchor]?.length ?? 0
  const gapY =
    rows > 1
      ? clamp((SIZE.comfort - heights[anchor]) / (rows - 1), SIZE.rowGap, SIZE.maxRowGap)
      : SIZE.maxRowGap
  const span = (stack: PlacedNode[]) =>
    total(stack.map((node) => node.h)) + Math.max(0, stack.length - 1) * gapY
  const height = Math.max(0, ...stacks.map(span))
  const centre = (node: PlacedNode) => node.y + node.h / 2

  if (rows) settle(stacks[anchor], [], height, gapY)
  // Bên phải cột cao nhất: con quây quanh tâm của cha.
  for (let i = anchor + 1; i < stacks.length; i++) {
    const stack = stacks[i]
    const wanted: (number | undefined)[] = []
    for (let start = 0; start < stack.length;) {
      const parent = primary.get(stack[start].name)
      let end = start + 1
      while (end < stack.length && primary.get(stack[end].name) === parent) end++
      const block = stack.slice(start, end)
      let y = parent ? centre(placed.get(parent)!) - span(block) / 2 : undefined
      for (const node of block) {
        wanted.push(y)
        if (y !== undefined) y += node.h + gapY
      }
      start = end
    }
    settle(stack, wanted, height, gapY)
  }
  // Bên trái: cha đứng giữa các con.
  for (let i = anchor - 1; i >= 0; i--) {
    const wanted = stacks[i].map((node) => {
      const children = edges
        .filter((edge) => edge.from === node.name)
        .map((edge) => placed.get(edge.to)!)
        .filter((child) => child.depth > node.depth)
      return children.length
        ? total(children.map(centre)) / children.length - node.h / 2
        : undefined
    })
    settle(stacks[i], wanted, height, gapY)
  }

  const flat = stacks.flat()
  for (const node of flat) node.y += SIZE.header + SIZE.pad

  const lines = edges.map((edge) => {
    const from = placed.get(edge.from)!
    const to = placed.get(edge.to)!
    // Nhiều quan hệ giữa cùng hai nút thì tách đầu đường, không để đè lên nhau.
    const twins = edges.filter((other) => other.from === edge.from && other.to === edge.to)
    const shift = (twins.indexOf(edge) - (twins.length - 1) / 2) * 8
    const x1 = from.x + from.w
    const y1 = centre(from) + shift
    const x2 = to.x
    const y2 = centre(to) + shift
    const bend = Math.max(40, (x2 - x1) / 2)
    return {
      ...edge,
      x1,
      y1,
      x2,
      y2,
      d: `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`,
    }
  })

  return {
    width: Math.max(frame, content + 2 * SIZE.pad),
    height: height + SIZE.header + 2 * SIZE.pad,
    columns,
    nodes: flat,
    edges: lines,
  }
}
