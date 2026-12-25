import type { AdminGraph, EdgeType, GraphSummary, NodeKind } from '@/types/admin.types'
import { at } from './activity'
import type { AdminData } from './data'
import { asOf, ref, type graphRecords } from './graphRecords'
import { period } from './metrics'
import { unmatched } from './run'

type Records = ReturnType<typeof graphRecords>
const kinds: NodeKind[] = ['COMPANY', 'PRODUCT', 'COUNTRY', 'INDUSTRY', 'POLICY', 'EVENT']
const types: EdgeType[] = [
  'REVENUE_FROM',
  'SOURCES_FROM',
  'PRODUCES',
  'SUPPLIES',
  'IN_INDUSTRY',
  'DEBT_SENSITIVITY',
  'TARGETS',
]

// Mỗi quan hệ có mặt ở cả hai đầu. Chỉ cộng chiều đi.
function outgoing(records: Records) {
  return records.flatMap((node) =>
    node.edges.filter((e) => e.direction === 'OUT').map((edge) => ({ from: ref(node), edge })),
  )
}

export function graphSummary(records: Records): GraphSummary {
  const edges = outgoing(records)
  const companies = records.filter((n) => n.kind === 'COMPANY')
  function check(
    kind: GraphSummary['checks'][number]['kind'],
    affected: { id: string; name: string }[],
  ) {
    const unique = new Map(affected.map((n) => [n.id, ref(n)]))
    return { kind, count: affected.length, nodes: [...unique.values()].slice(0, 5) }
  }
  return {
    asOf,
    checkedAt: at(25, 2, 15),
    nodes: records.length,
    edges: edges.length,
    companies: {
      total: companies.length,
      complete: companies.filter((n) => n.revenueShare !== null).length,
    },
    checks: [
      check(
        'NO_EVIDENCE',
        edges
          .filter(({ edge }) => !edge.evidence?.quote.trim() || !edge.evidence.document.trim())
          .map((e) => e.from),
      ),
      check(
        'NO_KNOWN_AT',
        edges.filter(({ edge }) => !edge.knownAt).map((e) => e.from),
      ),
      check(
        'REVENUE_OVER_100',
        companies.filter((n) => (n.revenueShare ?? 0) > 1),
      ),
      check(
        'ORPHAN',
        records.filter((n) => !n.edges.length),
      ),
    ],
  }
}

function missingNames(data: AdminData): AdminGraph['missing'] {
  const counts = new Map<string, number>()
  for (const run of period(data, '7d').runs) {
    if (run.origin !== 'SYSTEM' || !run.content) continue
    const names = new Set(run.content.links.filter((l) => !l.node).map((l) => l.mention))
    for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  return unmatched
    .flatMap((item) => {
      const analyses = counts.get(item.name)
      return analyses ? [{ ...item, analyses }] : []
    })
    .sort((a, b) => b.analyses - a.analyses)
}

export function graphFor(data: AdminData): AdminGraph {
  const { records, graph } = data
  if (!graph)
    return {
      ...graphSummary([]),
      nodesByKind: [],
      edgesByType: [],
      coverage: [],
      confidence: [],
      weakest: [],
      missing: [],
    }
  const edges = outgoing(records)
  const scored = edges.flatMap(({ from, edge: { other, type, confidence, extractor } }) =>
    extractor === 'LLM' && confidence !== null ? [{ from, to: other, type, confidence }] : [],
  )
  const companies = records.filter((n) => n.kind === 'COMPANY')
  const groups = new Set(companies.flatMap((n) => (n.group ? [n.group] : [])))
  return {
    ...graph,
    nodesByKind: kinds.map((kind) => ({
      kind,
      count: records.filter((n) => n.kind === kind).length,
    })),
    edgesByType: types.map((type) => {
      const rows = edges.filter((e) => e.edge.type === type)
      const count = (source: 'XBRL' | 'LLM' | 'MANUAL') =>
        rows.filter((e) => e.edge.extractor === source).length
      return { type, xbrl: count('XBRL'), llm: count('LLM'), manual: count('MANUAL') }
    }),
    coverage: [...groups].map((group) => {
      const rows = companies.filter((n) => n.group === group)
      return {
        group,
        total: rows.length,
        complete: rows.filter((n) => n.revenueShare !== null).length,
      }
    }),
    confidence: [9, 8, 7, 6, 5].map((i) => ({
      from: i / 10,
      to: (i + 1) / 10,
      count: scored.filter((e) => Math.min(9, Math.floor(e.confidence * 10)) === i).length,
    })),
    weakest: scored.sort((a, b) => a.confidence - b.confidence).slice(0, 10),
    missing: missingNames(data),
  }
}
