import type { ProviderConfig, ProviderDetail } from '@/types/provider.types'
import { configChanges, configValues, inBounds, limits, tasks } from '@/utils/providerConfig'
import type { ProviderCopy } from './content'

export type Edits = Record<string, string>
export function restoreEdits(base: ProviderConfig, before: ProviderConfig): Edits {
  return Object.fromEntries(configChanges(base, before).map((c) => [c.field, String(c.to ?? '')]))
}

// Chỉ ghi đè các ô đang sửa. Giữ chuỗi nhập dở, kể cả ô rỗng, qua các lần tải.
export function draftFor(p: ProviderDetail, edits: Edits, t: ProviderCopy) {
  const config = structuredClone(p.config)
  const errors: Edits = {}
  const values: Edits = {}
  for (const [field, value] of Object.entries(configValues(p.config))) {
    values[field] = edits[field] ?? String(value ?? '')
  }
  function number(field: string) {
    const raw = values[field]
    const n = /^\d+$/.test(raw) ? Number(raw) : NaN
    const range = p.bounds[field.split('.').at(-1)!]
    if (!inBounds(n, range)) errors[field] = t.range(range.min, range.max)
    return n
  }
  for (const name of limits) config.limits[name] = number('limits.' + name)
  if (config.newsRefreshMinutes !== null) config.newsRefreshMinutes = number('newsRefreshMinutes')
  if (config.tasks)
    for (const task of tasks) {
      const row = config.tasks[task]
      const prefix = 'tasks.' + task + '.'
      row.maxOutputTokens = number(prefix + 'maxOutputTokens')
      row.model = values[prefix + 'model']
      row.backupModel = values[prefix + 'backupModel'] || null
      if (!p.models.includes(row.model)) errors[prefix + 'model'] = t.invalidModel
      if (row.backupModel && (row.backupModel === row.model || !p.models.includes(row.backupModel)))
        errors[prefix + 'backupModel'] = t.invalidModel
    }
  return { values, errors, config, changes: configChanges(p.config, config) }
}

export function effects(p: ProviderDetail, next: ProviderConfig, t: ProviderCopy) {
  const notes: string[] = []
  const old = p.config
  const daily = next.limits.perDay
  const dailyChanged = daily !== old.limits.perDay
  if (dailyChanged && daily <= p.callsToday) notes.push(t.dailyWarning(p.callsToday, t.names[p.id]))
  if (
    next.newsRefreshMinutes &&
    (dailyChanged || next.newsRefreshMinutes !== old.newsRefreshMinutes)
  ) {
    const callsPerRefresh = 15
    notes.push(t.refreshWarning(Math.ceil(1440 / next.newsRefreshMinutes) * callsPerRefresh, daily))
  }
  const from = old.tasks,
    to = next.tasks
  if (from && to) {
    if (
      tasks.some((k) => to[k].model !== from[k].model || to[k].backupModel !== from[k].backupModel)
    )
      notes.push(t.modelWarning, t.qualityWarning)
    if (tasks.some((k) => to[k].maxOutputTokens < from[k].maxOutputTokens)) notes.push(t.cutWarning)
  }
  const median = p.week.medianMs
  if (
    median !== null &&
    next.limits.timeoutSeconds !== old.limits.timeoutSeconds &&
    next.limits.timeoutSeconds * 1000 < median
  )
    notes.push(t.timeoutWarning(median / 1000))
  return notes
}
