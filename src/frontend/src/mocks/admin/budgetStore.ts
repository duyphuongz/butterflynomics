import { changesBetween, invalidFields } from '@/features/admin/budget/config'
import type { BudgetConfig } from '@/types/admin.types'
import type { BudgetHistoryEntry } from '@/types/budget.types'
import { at } from './activity'

/** Tháng (giờ UTC) của bộ chi phí minh họa. */
export const budgetMonth = '2026-12'

export type BudgetStore = {
  version: number
  config: BudgetConfig | null
  /** Tháng mà `config.extraUsd` thuộc về; sang tháng khác thì tính là 0. */
  extraMonth: string
  autoPaused: boolean
  history: BudgetHistoryEntry[]
}

const initial: BudgetConfig = {
  monthlyUsd: 30,
  extraUsd: 0,
  dailyUsd: 2,
  autoAnalysesPerDay: 8,
  userAnalysesPerDay: 5,
  rungs: [
    { kind: 'WARN', percent: 80, enabled: true },
    { kind: 'STOP_AUTO', percent: 90, enabled: true },
    { kind: 'STOP_ALL', percent: 100, enabled: true },
  ],
}

// Kịch bản chưa đặt ngân sách có kho riêng, để lần lưu đầu tiên có tác dụng thật
// và cấu hình đã lưu ở kịch bản khác không lọt sang.
const storageKey = (noBudget: boolean) => 'bfn.mock.budget' + (noBudget ? '.unset' : '')
const memory = new Map<string, string>()

function defaults(noBudget: boolean): BudgetStore {
  if (noBudget)
    return { version: 0, config: null, extraMonth: budgetMonth, autoPaused: false, history: [] }
  const before = { ...structuredClone(initial), dailyUsd: 1 }
  return {
    version: 4,
    config: structuredClone(initial),
    extraMonth: budgetMonth,
    autoPaused: false,
    history: [
      {
        id: 'budget-4',
        at: at(15, 10, 20),
        by: 'Duy',
        kind: 'CONFIG',
        version: 4,
        before,
        changes: changesBetween(before, initial),
      },
    ],
  }
}

const validConfig = (config: unknown) => config === null || !invalidFields(config).length

function parse(raw: string): BudgetStore | null {
  const saved = JSON.parse(raw)
  // Bản trước chỉ lưu trần BudgetConfig.
  if (saved && typeof saved === 'object' && 'monthlyUsd' in saved)
    return invalidFields(saved).length
      ? null
      : { ...defaults(false), config: saved as BudgetConfig, history: [] }
  return Number.isSafeInteger(saved?.version) &&
    typeof saved.extraMonth === 'string' &&
    typeof saved.autoPaused === 'boolean' &&
    validConfig(saved.config) &&
    Array.isArray(saved.history) &&
    saved.history.every(
      (h: BudgetHistoryEntry) =>
        typeof h?.id === 'string' &&
        Number.isFinite(Date.parse(h.at)) &&
        ['CONFIG', 'AUTO_PAUSE', 'AUTO_RESUME'].includes(h.kind) &&
        validConfig(h.before) &&
        Array.isArray(h.changes),
    )
    ? (saved as BudgetStore)
    : null
}

export function readBudget(noBudget = false): BudgetStore {
  const key = storageKey(noBudget)
  try {
    const raw = memory.get(key) ?? localStorage.getItem(key)
    const saved = raw ? parse(raw) : null
    if (saved) return saved
  } catch {
    // Storage bị chặn hoặc JSON hỏng: dùng cấu hình minh họa ban đầu.
  }
  return defaults(noBudget)
}

export function writeBudget(store: BudgetStore, noBudget = false) {
  const key = storageKey(noBudget)
  const json = JSON.stringify(store)
  try {
    localStorage.setItem(key, json)
    memory.delete(key)
  } catch {
    memory.set(key, json)
  }
}

export function configFor(store: BudgetStore, month = budgetMonth): BudgetConfig | null {
  if (!store.config) return null
  return store.extraMonth === month ? store.config : { ...store.config, extraUsd: 0 }
}

/** Cấu hình đang áp dụng cho tháng đó; null khi chưa đặt ngân sách. */
export const currentBudget = (noBudget = false, month = budgetMonth) =>
  configFor(readBudget(noBudget), month)

/** Ghi thẳng cấu hình, không qua phiên bản và lịch sử. Dành cho test. */
export function saveBudget(config: BudgetConfig, noBudget = false) {
  writeBudget({ ...readBudget(noBudget), config, extraMonth: budgetMonth }, noBudget)
}
