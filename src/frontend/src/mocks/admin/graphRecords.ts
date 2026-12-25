import { getLanguage } from '@/hooks/useLanguage'
import type { AdminNode, EdgeType, NodeKind } from '@/types/admin.types'

type Node = Omit<AdminNode, 'analyses'>
type Edge = AdminNode['edges'][number]
export const asOf = '2026-12-25'
export const ref = ({ id, name }: Edge['other']) => ({ id, name })

export const graphNodes = {
  'cong-ty-c': { id: 'cong-ty-c', name: 'Công ty C' },
  'cong-ty-h': { id: 'cong-ty-h', name: 'Công ty H' },
  'linh-kien': { id: 'linh-kien', name: 'Linh kiện điện tử' },
  'trung-quoc': { id: 'trung-quoc', name: 'Trung Quốc' },
  my: { id: 'my', name: 'Mỹ' },
  'chau-au': { id: 'chau-au', name: 'Châu Âu' },
  'lap-rap': { id: 'lap-rap', name: 'Lắp ráp điện tử' },
}

const groups = [
  ['Phần cứng và bán dẫn', 'Hardware and semiconductors', 18, 17],
  ['Bán lẻ', 'Retail', 15, 14],
  ['Bất động sản, tiện ích', 'Real estate and utilities', 15, 12],
  ['Ô tô', 'Automotive', 12, 11],
  ['Thép và kim loại', 'Steel and metals', 10, 9],
  ['Nông nghiệp', 'Agriculture', 10, 8],
] as const

function node(
  kind: NodeKind,
  identity: Edge['other'],
  group: string | null = null,
  ticker: string | null = null,
): Node {
  return { ...identity, kind, group, ticker, asOf, revenueShare: null, edges: [] }
}

function series(kind: NodeKind, label: string, size: number) {
  return Array.from({ length: size }, (_, i) =>
    node(kind, { id: kind.toLowerCase() + '-' + (i + 1), name: label + ' A' + (i + 1) }),
  )
}

const channels: Record<EdgeType, [string | null, string | null, 1 | -1, string]> = {
  REVENUE_FROM: ['Doanh thu', 'Revenue', 1, 'doanh thu theo khu vực'],
  SOURCES_FROM: ['Chi phí', 'Cost', -1, 'rủi ro'],
  IN_INDUSTRY: [null, null, 1, 'giới thiệu'],
  PRODUCES: ['Cạnh tranh', 'Competition', 1, 'sản xuất'],
  SUPPLIES: ['Nguồn cung', 'Supply', -1, 'khách hàng'],
  DEBT_SENSITIVITY: ['Chi phí', 'Cost', -1, 'nợ vay'],
  TARGETS: ['Chính sách', 'Policy', -1, 'đối tượng áp dụng'],
}

function connect(
  from: Node,
  to: Node,
  type: EdgeType,
  weight: number | null,
  extractor: Edge['extractor'],
  confidence: number | null,
  excerpt: string,
) {
  const [vi, en, sign, section] = channels[type]
  const edge = {
    id: [from.id, type, to.id].join(':'),
    type,
    weight,
    channel: getLanguage() === 'en' ? en : vi,
    sign,
    extractor,
    confidence,
    validFrom: '2025-01-01',
    validTo: null,
    knownAt: '2026-02-14',
    evidence: {
      quote: 'Đoạn trích minh họa: ' + excerpt + '.',
      document:
        type === 'TARGETS'
          ? 'Văn bản chính sách minh họa'
          : 'Báo cáo thường niên minh họa, phần ' + section,
      url: null,
    },
  }
  from.edges.push({ ...edge, direction: 'OUT', other: ref(to) })
  to.edges.push({ ...edge, direction: 'IN', other: ref(from) })
  if (type === 'REVENUE_FROM') {
    // Trọng số mẫu có hai chữ số thập phân. Cộng theo điểm phần trăm.
    from.revenueShare = Math.round(((from.revenueShare ?? 0) + (weight ?? 0)) * 100) / 100
  }
}

// Trừ ba quan hệ LLM trong mẫu khỏi khoảng 0.5–0.6. Xen kẽ điểm giữa các loại quan hệ.
function scores() {
  const counts = [15, 41, 87, 142, 91]
  const values = counts.flatMap((count, bucket) =>
    Array.from(
      { length: count },
      (_, i) => (bucket ? 50 + 10 * bucket + (i % 10) : 58 + (i % 2)) / 100,
    ),
  )
  let index = 0
  return () => values[(index++ * 137) % values.length]
}

export function graphRecords(healthy: boolean) {
  const english = getLanguage() === 'en'
  const covered: Node[] = []
  const companies = groups.flatMap(([vi, en, total, complete], g) => {
    const group = english ? en : vi
    return Array.from({ length: total }, (_, i) => {
      const code = String.fromCharCode(65 + g) + (i + 1)
      const company =
        g === 0 && i < 2
          ? node('COMPANY', graphNodes[i ? 'cong-ty-h' : 'cong-ty-c'], group, i ? 'CTYH' : 'CTYC')
          : node('COMPANY', { id: 'cong-ty-' + code.toLowerCase(), name: 'Công ty ' + code }, group)
      if (i < complete) covered.push(company)
      return company
    })
  })
  const products = [node('PRODUCT', graphNodes['linh-kien']), ...series('PRODUCT', 'Sản phẩm', 45)]
  const regions = [
    node('COUNTRY', graphNodes.my),
    node('COUNTRY', graphNodes['trung-quoc']),
    node('COUNTRY', graphNodes['chau-au']),
    ...series('COUNTRY', 'Khu vực', 28),
  ]
  const industries = [node('INDUSTRY', graphNodes['lap-rap']), ...series('INDUSTRY', 'Ngành', 23)]
  const policies = series('POLICY', 'Chính sách', 10)
  const events = series('EVENT', 'Sự kiện lãi suất', 9)

  const [c, h] = companies
  const [us, china, europe] = regions
  connect(c, us, 'REVENUE_FROM', 0.61, 'XBRL', null, 'phần doanh thu tại Mỹ')
  connect(c, china, 'REVENUE_FROM', 0.27, 'XBRL', null, 'phần doanh thu tại Trung Quốc')
  connect(
    c,
    europe,
    'REVENUE_FROM',
    healthy ? 0.12 : 0.16,
    'MANUAL',
    null,
    'phần doanh thu tại châu Âu',
  )
  connect(
    c,
    products[0],
    'SOURCES_FROM',
    0.38,
    'LLM',
    0.58,
    'công ty phụ thuộc linh kiện nhập khẩu',
  )
  connect(c, industries[0], 'IN_INDUSTRY', null, 'MANUAL', null, 'mô tả hoạt động chính')
  connect(h, products[0], 'PRODUCES', 0.7, 'LLM', 0.52, 'công ty có nhà máy linh kiện tại Mỹ')
  connect(h, c, 'SUPPLIES', 0.12, 'LLM', 0.55, 'công ty nêu tên khách hàng lớn')
  connect(h, us, 'REVENUE_FROM', 0.83, 'XBRL', null, 'phần doanh thu tại Mỹ')

  // 69 công ty còn lại có 4 hoặc 5 khu vực, mỗi công ty cộng đúng 100%.
  covered.slice(2).forEach((company, i) => {
    const shares = i < 32 ? [35, 25, 20, 15, 5] : [40, 30, 20, 10]
    shares.forEach((share, j) => {
      const region = regions[(i + j) % regions.length]
      connect(
        company,
        region,
        'REVENUE_FROM',
        share / 100,
        i < 41 && j === 0 ? 'MANUAL' : 'XBRL',
        null,
        company.name + ' có ' + share + '% doanh thu tại ' + region.name,
      )
    })
  })

  // Số quan hệ bổ sung theo từng nguồn, sau khi trừ các dòng mẫu phía trên.
  const score = scores()
  const others = companies.slice(2)
  function add(
    from: Node,
    to: Node,
    type: EdgeType,
    weight: number | null,
    source: Edge['extractor'],
    verb: string,
  ) {
    connect(
      from,
      to,
      type,
      weight,
      source,
      source === 'LLM' ? score() : null,
      [from.name, verb, to.name].join(' '),
    )
  }
  companies.slice(1).forEach((company, i) => {
    const industry = industries[(i + 1) % industries.length]
    add(company, industry, 'IN_INDUSTRY', null, 'MANUAL', 'thuộc ngành')
  })
  others.forEach((company, i) => {
    const event = events[i % events.length]
    add(company, event, 'DEBT_SENSITIVITY', 0.2, 'XBRL', 'có chi phí vay thay đổi theo')
  })
  for (let i = 0; i < 147; i++) {
    const company = others[i % others.length]
    const product = products[i % products.length]
    add(company, product, 'SOURCES_FROM', 0.25, 'LLM', 'nhập')
    if (i < 120) {
      const output = products[(i + 1) % products.length]
      add(company, output, 'PRODUCES', 0.4, i < 83 ? 'LLM' : 'MANUAL', 'sản xuất')
    }
    if (i < 95) {
      const buyer = others[(i + (i < others.length ? 1 : 2)) % others.length]
      add(company, buyer, 'SUPPLIES', 0.15, i < 89 ? 'LLM' : 'MANUAL', 'cung cấp hàng cho')
    }
    if (i < 57) {
      const policy = policies[i % policies.length]
      add(policy, company, 'TARGETS', null, 'LLM', 'áp dụng cho')
    }
  }
  return [...companies, ...products, ...regions, ...industries, ...policies, ...events]
}
