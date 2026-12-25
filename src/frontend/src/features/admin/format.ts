import type { AdminRunRow, Citations, Range } from '@/types/admin.types'
import type { Language } from '@/hooks/useLanguage'
import { localTime } from '@/utils/workspaceTime'
import type { adminContent } from './content'

export function adminRange(params: URLSearchParams): Range {
  const requested = params.get('range')
  return requested === '24h' || requested === '30d' ? requested : '7d'
}
export function adminDate(iso: string, language: Language, year = false) {
  const calendar = iso.length === 10
  return new Date(iso).toLocaleDateString(language === 'vi' ? 'en-GB' : 'en-US', {
    month: '2-digit',
    day: '2-digit',
    year: year ? 'numeric' : undefined,
    timeZone: calendar ? 'UTC' : undefined,
  })
}
export function seriesLabel(start: string, hourly: boolean, language: Language) {
  return hourly ? localTime(start) : adminDate(start, language)
}
export function duration(ms: number | null, unit: string) {
  return ms === null ? '—' : Number((ms / 1000).toFixed(1)) + ' ' + unit
}
export const usd = (amount: number) => '$' + amount.toFixed(2)
export const runCost = (run: AdminRunRow) => (run.step === 'READ' ? '—' : usd(run.costUsd))
export const claims = (c: Citations) => c.cited + c.dropped + c.speculative
export function citationRate(c: Citations) {
  const total = claims(c)
  return total ? (100 * c.cited) / total : null
}
export function jobTime(iso: string | null, now: string, language: Language) {
  if (!iso) return '—'
  const date = new Date(iso)
  const day = adminDate(iso, language)
  return (date.toDateString() === new Date(now).toDateString() ? '' : day + ', ') + localTime(iso)
}
export function stepName(steps: typeof adminContent.vi.steps, key: string | null) {
  return key && Object.hasOwn(steps, key) ? steps[key as keyof typeof steps] : key
}

export function modelName(models: (typeof adminContent.vi)['models'], model: string) {
  return model
    .split(', ')
    .map((key) => (Object.hasOwn(models, key) ? models[key as keyof typeof models] : key))
    .join(', ')
}
