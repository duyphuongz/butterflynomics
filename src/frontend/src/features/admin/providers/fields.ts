import type { ConfigChange, ProviderDetail, ProviderId } from '@/types/provider.types'
import { adminContent } from '@/features/admin/content'
import { adminDate, modelName } from '@/features/admin/format'
import type { Language } from '@/hooks/useLanguage'
import { limits, parts, tasks } from '@/utils/providerConfig'
import { localTime } from '@/utils/workspaceTime'
import type { ProviderCopy } from './content'

export function limitsFor(p: ProviderDetail, t: ProviderCopy) {
  const names: (keyof typeof t.labels)[] = [...limits]
  if (p.config.newsRefreshMinutes !== null) names.unshift('newsRefreshMinutes')
  return names.map((name) => {
    const help = t.help[name]
    return {
      field: name === 'newsRefreshMinutes' ? name : 'limits.' + name,
      label: t.labels[name],
      unit: t.units[name],
      help: typeof help === 'string' ? help : help[p.id],
    }
  })
}

export function modelText(model: string | null, t: ProviderCopy, lang: Language) {
  if (!model) return t.noBackup
  const label = modelName(adminContent[lang].models, model)
  return label === model ? model : label + t.sample
}
export const stamp = (at: string, lang: Language) => adminDate(at, lang) + ', ' + localTime(at)
export const mask = (last4: string) => '••••' + last4.slice(-4)

export function changeText(
  change: ConfigChange['changes'][number],
  t: ProviderCopy,
  lang: Language,
) {
  const { field, from, to } = change
  const segments = field.split('.')
  const task = tasks.find((k) => k === segments[1])
  const part = parts.find((k) => k === segments[2])
  const name = segments.at(-1) as keyof typeof t.labels
  const isTask = segments[0] === 'tasks' && task && part
  const label = isTask
    ? t.taskNames[task] + ': ' + (part === 'maxOutputTokens' ? t.tokenLabel : t[part].toLowerCase())
    : (t.labels[name] ?? field)
  const show = (v: typeof from) => {
    if (isTask && part !== 'maxOutputTokens')
      return modelText(v === null ? null : String(v), t, lang)
    if (v === null) return '—'
    return String(v) + ' ' + (isTask ? t.token : (t.units[name]?.(Number(v)) ?? ''))
  }
  return { label, from: show(from), to: show(to) }
}

export function logEntry(h: ConfigChange, t: ProviderCopy, lang: Language) {
  let title = h.kind === 'CONFIG' ? t.version(h.version) : t.kinds[h.kind]
  if (h.kind === 'KEY' && h.keyLast4) title += ' ' + mask(h.keyLast4)
  if (h.kind === 'PAUSE') title += ' ' + (h.until ? t.until(stamp(h.until, lang)) : t.indefinite)
  return {
    id: h.id,
    title,
    at: stamp(h.at, lang),
    before: h.before,
    changes: h.kind === 'CONFIG' ? h.changes.map((c) => changeText(c, t, lang)) : undefined,
  }
}

export const envNames: Partial<Record<ProviderId, string>> = {
  gemini: 'BFN_GEMINI_API_KEY',
  tinyfish: 'BFN_TINYFISH_API_KEY',
  price: 'BFN_PRICE_API_KEY',
}
