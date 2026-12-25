import type { ConfigChange, LlmTask, ProviderConfig, ProviderDetail } from '@/types/provider.types'

export const tasks: LlmTask[] = ['WRITE', 'EXTRACT', 'NEWS_SUMMARY', 'NEWS_FILTER']
export const parts = ['model', 'backupModel', 'maxOutputTokens'] as const
export const limits = ['perMinute', 'perDay', 'timeoutSeconds', 'retries', 'breakerErrors'] as const
type Values = Record<string, string | number | null>

export function configValues(config: ProviderConfig): Values {
  const values: Values = {}
  for (const name of limits) values['limits.' + name] = config.limits[name]
  if (config.newsRefreshMinutes !== null) values.newsRefreshMinutes = config.newsRefreshMinutes
  if (config.tasks) {
    for (const task of tasks) {
      for (const part of parts) values['tasks.' + task + '.' + part] = config.tasks[task][part]
    }
  }
  return values
}

export function configChanges(
  before: ProviderConfig,
  after: ProviderConfig,
): ConfigChange['changes'] {
  const from = configValues(before)
  const to = configValues(after)
  return Object.keys(from)
    .filter((k) => from[k] !== to[k])
    .map((field) => ({ field, from: from[field], to: to[field] }))
}

export function inBounds(value: unknown, range: ProviderDetail['bounds'][string]) {
  return (
    typeof value === 'number' && Number.isInteger(value) && value >= range.min && value <= range.max
  )
}
