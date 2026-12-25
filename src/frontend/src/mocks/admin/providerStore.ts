import type {
  ConfigChange,
  ProviderConfig,
  ProviderDetail,
  ProviderId,
} from '@/types/provider.types'
import { configChanges, inBounds, limits, tasks, parts } from '@/utils/providerConfig'
import { at } from './activity'

export const providerIds: ProviderId[] = ['gemini', 'tinyfish', 'sec', 'price']
export const models = ['gemini-3.5-flash-lite', 'mid', 'big']

const ceilings = {
  gemini: [1000, 50000, 120],
  tinyfish: [30, 12000, 60],
  sec: [600, 100000, 60],
  price: [60, 5000, 120],
}
export function boundsFor(id: ProviderId): ProviderDetail['bounds'] {
  const [perMinute, perDay, timeout] = ceilings[id]
  const bounds: ProviderDetail['bounds'] = {
    perMinute: { min: 1, max: perMinute },
    perDay: { min: 1, max: perDay },
    timeoutSeconds: { min: 1, max: timeout },
    retries: { min: 0, max: 5 },
    breakerErrors: { min: 1, max: 50 },
  }
  if (id === 'tinyfish') bounds.newsRefreshMinutes = { min: 5, max: 240 }
  if (id === 'gemini') bounds.maxOutputTokens = { min: 64, max: 8192 }
  return bounds
}

type Saved = Pick<ProviderDetail, 'version' | 'config' | 'key' | 'history' | 'pausedUntil'> & {
  paused: boolean
  checks: {
    calls: number
    failed: number
    lastSuccessAt: string | null
    lastFailureAt: string | null
  }
}
export type ProviderStore = Record<ProviderId, Saved>

function initial(
  id: ProviderId,
  version: number,
  last4: string | null,
  limits: ProviderConfig['limits'],
): Saved {
  const [lite, mid, big] = models
  return {
    version,
    paused: false,
    pausedUntil: null,
    history: [],
    checks: { calls: 0, failed: 0, lastSuccessAt: null, lastFailureAt: null },
    key: last4 ? { last4, source: 'ENV', setAt: at(18, 7) } : null,
    config: {
      limits,
      newsRefreshMinutes: id === 'tinyfish' ? 15 : null,
      tasks:
        id === 'gemini'
          ? {
              WRITE: { model: big, backupModel: mid, maxOutputTokens: 4096 },
              EXTRACT: { model: lite, backupModel: mid, maxOutputTokens: 1024 },
              NEWS_SUMMARY: { model: lite, backupModel: null, maxOutputTokens: 2048 },
              NEWS_FILTER: { model: lite, backupModel: null, maxOutputTokens: 256 },
            }
          : null,
    },
  }
}

function defaults(empty: boolean): ProviderStore {
  const state = {
    gemini: initial('gemini', 7, '7Qx2', {
      perMinute: 10,
      perDay: 500,
      timeoutSeconds: 30,
      retries: 2,
      breakerErrors: 5,
    }),
    tinyfish: initial('tinyfish', 3, 'm0Ka', {
      perMinute: 30,
      perDay: 2000,
      timeoutSeconds: 8,
      retries: 1,
      breakerErrors: 5,
    }),
    sec: initial('sec', 1, null, {
      perMinute: 300,
      perDay: 20000,
      timeoutSeconds: 20,
      retries: 3,
      breakerErrors: 10,
    }),
    price: initial('price', 1, 'demo', {
      perMinute: 30,
      perDay: 1000,
      timeoutSeconds: 30,
      retries: 2,
      breakerErrors: 10,
    }),
  }
  if (!empty) {
    const v6 = structuredClone(state.gemini.config)
    v6.tasks!.WRITE.maxOutputTokens = 6144
    const v5 = structuredClone(v6)
    v5.limits.perDay = 300
    const entry = { kind: 'CONFIG', by: 'Duy', keyLast4: null, until: null } as const
    state.gemini.history = [
      {
        ...entry,
        id: '3',
        provider: 'gemini',
        at: at(22, 9, 12),
        version: 7,
        before: v6,
        changes: [{ field: 'tasks.WRITE.maxOutputTokens', from: 6144, to: 4096 }],
      },
      {
        ...entry,
        id: '1',
        provider: 'gemini',
        at: at(20, 21, 40),
        version: 6,
        before: v5,
        changes: [{ field: 'limits.perDay', from: 300, to: 500 }],
      },
    ]
    state.tinyfish.history = [
      {
        ...entry,
        id: '2',
        provider: 'tinyfish',
        at: at(21, 8, 5),
        version: 3,
        before: { ...state.tinyfish.config, newsRefreshMinutes: 30 },
        changes: [{ field: 'newsRefreshMinutes', from: 30, to: 15 }],
      },
    ]
  }
  return state
}

const dateOrNull = (value: string | null) =>
  value === null || (typeof value === 'string' && Number.isFinite(Date.parse(value)))
const suffix = (value: string | null) =>
  value === null || (typeof value === 'string' && value.length === 4)
const count = (value: number) => Number.isSafeInteger(value) && value >= 0

// Kiểm tra cả kiểu lẫn danh sách trường trước khi lưu thân yêu cầu vào mock.
function shape(value: unknown, names: readonly string[]): value is Record<string, unknown> {
  return (
    !!value &&
    typeof value === 'object' &&
    Object.keys(value).length === names.length &&
    names.every((k) => Object.hasOwn(value, k))
  )
}
export function invalidFields(id: ProviderId, config: unknown) {
  const bounds = boundsFor(id)
  const errors: string[] = []
  if (!shape(config, ['limits', 'tasks', 'newsRefreshMinutes'])) return ['config']
  if (!shape(config.limits, limits)) errors.push('limits')
  else
    for (const name of limits)
      if (!inBounds(config.limits[name], bounds[name])) errors.push('limits.' + name)
  if (
    id === 'tinyfish'
      ? !inBounds(config.newsRefreshMinutes, bounds.newsRefreshMinutes)
      : config.newsRefreshMinutes !== null
  )
    errors.push('newsRefreshMinutes')
  if (id !== 'gemini') {
    if (config.tasks !== null) errors.push('tasks')
  } else if (!shape(config.tasks, tasks)) errors.push('tasks')
  else
    for (const task of tasks) {
      const row = config.tasks[task]
      const prefix = 'tasks.' + task + '.'
      if (!shape(row, parts)) {
        errors.push('tasks.' + task)
        continue
      }
      if (typeof row.model !== 'string' || !models.includes(row.model))
        errors.push(prefix + 'model')
      if (
        row.backupModel !== null &&
        (typeof row.backupModel !== 'string' ||
          !models.includes(row.backupModel) ||
          row.backupModel === row.model)
      )
        errors.push(prefix + 'backupModel')
      if (!inBounds(row.maxOutputTokens, bounds.maxOutputTokens))
        errors.push(prefix + 'maxOutputTokens')
    }
  return errors
}
function validConfig(id: ProviderId, config: unknown): config is ProviderConfig {
  return !invalidFields(id, config).length
}

export function logChange(
  state: ProviderStore,
  id: ProviderId,
  entry: Pick<ConfigChange, 'kind'> &
    Partial<Pick<ConfigChange, 'version' | 'changes' | 'before' | 'keyLast4' | 'until'>>,
) {
  const record: ConfigChange = {
    id: crypto.randomUUID(),
    provider: id,
    at: new Date().toISOString(),
    by: entry.kind === 'AUTO_RESUME' ? 'System' : 'Duy',
    version: null,
    changes: [],
    before: null,
    keyLast4: null,
    until: null,
    ...entry,
  }
  state[id].history.unshift(record)
  return record
}

export function updateConfig(state: ProviderStore, id: ProviderId, config: ProviderConfig) {
  const saved = state[id]
  const changes = configChanges(saved.config, config)
  if (!changes.length) return
  saved.version++
  logChange(state, id, { kind: 'CONFIG', version: saved.version, before: saved.config, changes })
  saved.config = config
}

function validChange(id: ProviderId, h: ConfigChange) {
  return (
    h.provider === id &&
    typeof h.id === 'string' &&
    typeof h.by === 'string' &&
    h.at !== null &&
    dateOrNull(h.at) &&
    ['CONFIG', 'KEY', 'PAUSE', 'RESUME', 'AUTO_RESUME'].includes(h.kind) &&
    suffix(h.keyLast4) &&
    dateOrNull(h.until) &&
    (h.kind === 'CONFIG'
      ? h.version !== null && count(h.version) && !!h.before && validConfig(id, h.before)
      : h.before === null) &&
    Array.isArray(h.changes) &&
    h.changes.every(
      (c) =>
        typeof c.field === 'string' &&
        [c.from, c.to].every((v) => v === null || typeof v === 'number' || models.includes(v)),
    )
  )
}

function validSaved(id: ProviderId, s: Saved) {
  const { key, checks } = s
  return (
    count(s.version) &&
    s.version > 0 &&
    typeof s.paused === 'boolean' &&
    dateOrNull(s.pausedUntil) &&
    (key === null ||
      (id !== 'sec' &&
        Object.keys(key).length === 3 &&
        key.last4 !== null &&
        suffix(key.last4) &&
        ['ENV', 'STORED'].includes(key.source) &&
        dateOrNull(key.setAt))) &&
    count(checks.calls) &&
    count(checks.failed) &&
    checks.failed <= checks.calls &&
    dateOrNull(checks.lastSuccessAt) &&
    dateOrNull(checks.lastFailureAt) &&
    validConfig(id, s.config) &&
    Array.isArray(s.history) &&
    s.history.every((h) => validChange(id, h))
  )
}

// Tách bộ trống để đổi kịch bản không mang theo lượt thử của bộ có dữ liệu.
const storageKey = (empty: boolean) => 'bfn.mock.providerState' + (empty ? '.empty' : '')
const memory = new Map<string, string>()
export function saveProviders(state: ProviderStore, empty: boolean) {
  const key = storageKey(empty)
  const json = JSON.stringify({ schema: 1, state })
  try {
    localStorage.setItem(key, json)
    memory.delete(key)
  } catch {
    memory.set(key, json)
  }
}
function readProviders(empty: boolean): ProviderStore {
  const key = storageKey(empty)
  try {
    const raw = memory.get(key) ?? localStorage.getItem(key)
    if (raw) {
      const { schema, state } = JSON.parse(raw)
      if (schema === 1 && providerIds.every((id) => validSaved(id, state[id]))) return state
    }
  } catch {
    // Storage bị chặn, JSON hỏng hoặc thiếu trường lồng nhau.
  }
  const state = defaults(empty)
  saveProviders(state, empty)
  return state
}

// Tính cả khoảng thời gian đóng tab. Lần đọc đầu tiên sau hạn chỉ ghi một AUTO_RESUME.
export function loadProviders(empty: boolean): ProviderStore {
  const state = readProviders(empty)
  let changed = false
  try {
    if (localStorage.getItem('bfn.mock.providers') === 'paused') {
      localStorage.removeItem('bfn.mock.providers')
      state.gemini.paused = true
      state.gemini.pausedUntil = new Date(Date.now() + 3600000).toISOString()
      logChange(state, 'gemini', { kind: 'PAUSE', until: state.gemini.pausedUntil })
      changed = true
    }
  } catch {
    /* Không có cờ khi storage bị chặn. */
  }
  for (const id of providerIds) {
    const s = state[id]
    if (s.paused && s.pausedUntil && Date.parse(s.pausedUntil) <= Date.now()) {
      const entry = logChange(state, id, { kind: 'AUTO_RESUME' })
      entry.at = s.pausedUntil
      s.paused = false
      s.pausedUntil = null
      changed = true
    }
  }
  if (changed) saveProviders(state, empty)
  return state
}
