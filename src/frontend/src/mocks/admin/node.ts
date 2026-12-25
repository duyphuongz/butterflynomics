import type { AdminNode, AdminNodeMatch } from '@/types/admin.types'
import type { AdminData } from './data'

export function nodeFor(data: AdminData, id: string): AdminNode | undefined {
  const node = data.records.find((record) => record.id === id)
  if (!node) return
  const analyses = data.runs
    .filter(
      ({ origin, content }) =>
        origin === 'SYSTEM' &&
        (content?.links.some((link) => link.node?.id === id) ||
          content?.topNodes.some((top) => top.id === id)),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 10)
    .map(({ id, createdAt }) => ({ id, createdAt }))
  return { ...node, analyses }
}

function plain(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd')
}

export function searchNodes({ records }: AdminData, query: string): AdminNodeMatch[] {
  const term = plain(query.trim())
  if (!term) return []
  const prefix: AdminNodeMatch[] = []
  const rest: AdminNodeMatch[] = []
  for (const { id, name, kind, ticker } of records) {
    const label = plain(name)
    if (label.startsWith(term)) prefix.push({ id, name, kind })
    else if (label.includes(term) || (ticker && plain(ticker).includes(term)))
      rest.push({ id, name, kind })
  }
  return [...prefix, ...rest].slice(0, 10)
}
