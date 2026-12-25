import { afterEach, describe, expect, it } from 'vitest'
import type { BudgetConfig } from '@/types/admin.types'
import type { BudgetState } from '@/types/budget.types'
import { handleAdminRequest } from '@/mocks/adminMock'
import { budgetStop } from './budget'
import { currentBudget, readBudget, saveBudget } from './budgetStore'
import { adminData } from './data'
import { metricsFor } from './metrics'

const admin = { userId: 'a', email: 'a@example.test', role: 'ADMIN' as const }
function call(method: string, path: string, body?: Record<string, unknown>) {
  return handleAdminRequest(method, new URL('http://localhost/api/admin/' + path), admin, body)
}
async function read(response: Response) {
  return (await response.json()).data as BudgetState
}
const load = async () => read(call('GET', 'costs/budget'))
const put = (version: number, config: unknown) => call('PUT', 'costs/budget', { version, config })
const rungs = (config: BudgetConfig, patch: Partial<BudgetConfig['rungs'][number]>, at = 2) =>
  config.rungs.map((r, i) => (i === at ? { ...r, ...patch } : r))

// Đúng giờ của bộ số minh họa: 14:32 ngày 25/12 giờ Việt Nam. Tháng 12 tốn $12.40, hôm nay $0.29.
const now = Date.parse('2026-12-25T07:32:00Z')
const base = () => currentBudget()!

afterEach(() => localStorage.clear())

describe('GET và PUT ngân sách', () => {
  it('trả cấu hình, phiên bản và lịch sử ban đầu', async () => {
    const state = await load()
    expect(state.version).toBe(4)
    expect(state.config?.monthlyUsd).toBe(30)
    expect(state.autoPaused).toBe(false)
    expect(state.history[0].changes).toEqual([{ field: 'dailyUsd', from: 1, to: 2 }])
  })

  it('lưu thành phiên bản mới, giữ sau khi đọc lại, Tổng quan đổi theo', async () => {
    const state = await load()
    const saved = await read(put(4, { ...state.config!, monthlyUsd: 40, extraUsd: 2.5 }))
    expect(saved.version).toBe(5)
    expect(saved.history).toHaveLength(2)
    expect(saved.history[0].before?.monthlyUsd).toBe(30)
    expect(readBudget().config?.monthlyUsd).toBe(40)
    expect(metricsFor(adminData('alerts'), '7d').budget.limitUsd).toBe(42.5)
  })

  it('không đổi gì thì không tạo phiên bản', async () => {
    const state = await load()
    expect((await read(put(4, state.config))).version).toBe(4)
  })

  it('sai phiên bản trả 409 và không ghi', async () => {
    const response = put(3, { ...base(), monthlyUsd: 99 })
    expect(response.status).toBe(409)
    expect((await response.json()).error.code).toBe('CONFIG_CHANGED')
    expect(base().monthlyUsd).toBe(30)
  })

  it('số sai trả 422 kèm tên từng trường', async () => {
    const config = base()
    const response = put(4, {
      ...config,
      monthlyUsd: 0,
      dailyUsd: 1.234,
      userAnalysesPerDay: 2.5,
      rungs: rungs(config, { percent: 70 }),
    })
    expect(response.status).toBe(422)
    const { error } = await response.json()
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details.map((d: { field: string }) => d.field)).toEqual([
      'config.monthlyUsd',
      'config.dailyUsd',
      'config.userAnalysesPerDay',
      'config.rungs.STOP_ALL.percent',
    ])
    expect(put(4, { monthlyUsd: 30 }).status).toBe(422)
  })

  it('mức đang tắt không tham gia so thứ tự', () => {
    const config = base()
    expect(
      put(4, { ...config, rungs: rungs(config, { percent: 50, enabled: false }) }).status,
    ).toBe(200)
  })

  it('đọc được dữ liệu cũ chỉ lưu BudgetConfig', async () => {
    localStorage.setItem('bfn.mock.budget', JSON.stringify({ ...base(), monthlyUsd: 12 }))
    const state = await load()
    expect(state.config?.monthlyUsd).toBe(12)
    expect(state.history).toEqual([])
  })

  it('phần cộng thêm chỉ tính cho tháng đã lưu', () => {
    saveBudget({ ...base(), extraUsd: 5 })
    expect(currentBudget(false, '2026-12')?.extraUsd).toBe(5)
    expect(currentBudget(false, '2027-01')?.extraUsd).toBe(0)
  })

  it('chặn người không phải quản trị viên', () => {
    const url = new URL('http://localhost/api/admin/costs/budget')
    expect(handleAdminRequest('GET', url, null).status).toBe(401)
    expect(handleAdminRequest('PUT', url, { ...admin, role: 'USER' }, {}).status).toBe(403)
  })
})

describe('chưa đặt ngân sách', () => {
  it('lần lưu đầu đặt được và hết trạng thái chưa đặt', async () => {
    const config = base()
    localStorage.setItem('bfn.mock.admin', 'no-budget')
    expect(await load()).toMatchObject({ version: 0, config: null, history: [] })
    expect(metricsFor(adminData('no-budget'), '7d').budget.limitUsd).toBeNull()
    expect(budgetStop(now)).toBeNull()

    const saved = await read(put(0, config))
    expect(saved.version).toBe(1)
    expect(saved.history[0].before).toBeNull()
    expect(metricsFor(adminData('no-budget'), '7d').budget.limitUsd).toBe(30)
    const costs = await (call('GET', 'costs') as Response).json()
    expect(costs.data.budget.monthlyUsd).toBe(30)
  })
})

describe('tự phân tích', () => {
  it('ngừng và bật lại, ghi lịch sử, không đổi phiên bản', async () => {
    const stopped = await read(call('POST', 'costs/auto-analysis', { enabled: false }))
    expect(stopped).toMatchObject({ autoPaused: true, version: 4 })
    expect(stopped.history[0].kind).toBe('AUTO_PAUSE')
    expect((await (call('GET', 'costs') as Response).json()).data.autoPaused).toBe(true)
    const again = await read(call('POST', 'costs/auto-analysis', { enabled: false }))
    expect(again.history).toHaveLength(2)
    const resumed = await read(call('POST', 'costs/auto-analysis', { enabled: true }))
    expect(resumed.autoPaused).toBe(false)
    expect(resumed.history[0].kind).toBe('AUTO_RESUME')
  })

  it('thân sai trả 422', () => {
    expect(call('POST', 'costs/auto-analysis', { enabled: 'no' }).status).toBe(422)
  })
})

describe('budgetStop', () => {
  it('không chặn với cấu hình mặc định', () => {
    expect(budgetStop(now)).toBeNull()
  })

  it('chặn đúng tại ngưỡng mức cuối, không chặn khi mức cuối tắt', () => {
    saveBudget({ ...base(), monthlyUsd: 12.4 })
    expect(budgetStop(now)).toBe('STOP_ALL')
    saveBudget({ ...base(), monthlyUsd: 12.41 })
    expect(budgetStop(now)).toBeNull()
    saveBudget({ ...base(), monthlyUsd: 1, rungs: rungs(base(), { enabled: false }) })
    expect(budgetStop(now)).toBeNull()
  })

  it('tính theo phần trăm của ngân sách cộng phần thêm', () => {
    saveBudget({ ...base(), monthlyUsd: 10, extraUsd: 2, rungs: rungs(base(), { percent: 104 }) })
    expect(budgetStop(now)).toBeNull()
    saveBudget({ ...base(), rungs: rungs(base(), { percent: 103 }) })
    expect(budgetStop(now)).toBe('STOP_ALL')
  })

  it('chặn theo trần ngày và gỡ khi sang ngày UTC sau', () => {
    saveBudget({ ...base(), dailyUsd: 0.29 })
    expect(budgetStop(now)).toBe('DAILY_CAP')
    expect(budgetStop(Date.parse('2026-12-26T00:00:00Z'))).toBeNull()
  })

  it('chạm cả hai thì báo trần ngày vì chặn cả người trả tiền, sang tháng mới thì gỡ', () => {
    saveBudget({ ...base(), monthlyUsd: 10, dailyUsd: 0.1 })
    expect(budgetStop(now)).toBe('DAILY_CAP')
    expect(budgetStop(Date.parse('2026-12-26T00:00:00Z'))).toBe('STOP_ALL')
    expect(budgetStop(Date.parse('2027-01-01T00:00:00Z'))).toBeNull()
  })
})
