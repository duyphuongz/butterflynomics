import { changesBetween, invalidFields, reached, rungHit } from '@/features/admin/budget/config'
import { adminScenario } from '@/mocks/adminMock'
import { fail, ok } from '@/mocks/responses'
import type { BudgetConfig } from '@/types/admin.types'
import type { BudgetState } from '@/types/budget.types'
import { budgetMonth, configFor, currentBudget, readBudget, writeBudget } from './budgetStore'
import { adminData } from './data'
import { usdTotal } from './metrics'

export type BudgetStop = 'STOP_ALL' | 'DAILY_CAP'

/**
 * Hệ thống có đang ngừng nhận việc tốn tiền không, tại thời điểm `now` (mili giây).
 * - 'STOP_ALL': tháng UTC này đã chạm mức "Ngừng nhận bài mới" đang bật.
 * - 'DAILY_CAP': ngày UTC này đã chạm trần mỗi ngày (mở lại lúc 00:00 UTC).
 * - null: không bị chặn, hoặc chưa đặt ngân sách.
 * Chi phí lấy từ dữ liệu quản trị minh họa, cộng theo ngày UTC chứ không theo giờ,
 * nên khớp với trang Chi phí dù đồng hồ máy lệch giờ cố định của bộ số.
 */
export function budgetStop(now: number = Date.now()): BudgetStop | null {
  const scenario = adminScenario()
  const today = new Date(now).toISOString().slice(0, 10)
  const month = today.slice(0, 7)
  const config = currentBudget(scenario === 'no-budget', month)
  if (!config) return null
  const charges = adminData(scenario).charges.filter(
    (c) => c.at.startsWith(month) && c.at.slice(0, 10) <= today,
  )
  // Trần ngày xét trước vì chặn cả người trả tiền; mức cuối của tháng chỉ chặn gói Miễn phí.
  const todayUsd = usdTotal(charges.filter((c) => c.at.startsWith(today)))
  if (reached(todayUsd, config.dailyUsd)) return 'DAILY_CAP'
  return rungHit(config, 'STOP_ALL', usdTotal(charges)) ? 'STOP_ALL' : null
}

export function budgetRequest(
  method: string,
  pathname: string,
  body: Record<string, unknown>,
  noBudget: boolean,
): Response {
  const store = readBudget(noBudget)
  const state = (): BudgetState => ({
    version: store.version,
    config: configFor(store),
    autoPaused: store.autoPaused,
    history: store.history,
  })
  const entry = () => ({ id: crypto.randomUUID(), at: new Date().toISOString(), by: 'Duy' })

  if (pathname === '/api/admin/costs/budget') {
    if (method === 'GET') return ok(state())
    if (method === 'PUT') {
      if (body.version !== store.version)
        return fail(409, 'CONFIG_CHANGED', 'Configuration changed')
      const invalid = invalidFields(body.config)
      if (invalid.length)
        return fail(
          422,
          'VALIDATION_FAILED',
          'Invalid config',
          invalid.map((field) => ({
            field: field === 'config' ? field : 'config.' + field,
            message: 'Invalid value',
          })),
        )
      const config = body.config as BudgetConfig
      const before = configFor(store)
      const changes = changesBetween(before, config)
      if (changes.length) {
        store.version++
        store.history.unshift({
          ...entry(),
          kind: 'CONFIG',
          version: store.version,
          before,
          changes,
        })
        store.config = config
        store.extraMonth = budgetMonth
        writeBudget(store, noBudget)
      }
      return ok(state())
    }
  }

  if (pathname === '/api/admin/costs/auto-analysis' && method === 'POST') {
    if (typeof body.enabled !== 'boolean')
      return fail(422, 'VALIDATION_FAILED', 'Invalid value', [
        { field: 'enabled', message: 'Invalid value' },
      ])
    if (store.autoPaused === body.enabled) {
      store.autoPaused = !body.enabled
      store.history.unshift({
        ...entry(),
        kind: body.enabled ? 'AUTO_RESUME' : 'AUTO_PAUSE',
        version: null,
        before: null,
        changes: [],
      })
      writeBudget(store, noBudget)
    }
    return ok(state())
  }

  return fail(404, 'NOT_FOUND', `No mock handler for ${method} ${pathname}`)
}
