import { currentBudget } from '@/mocks/admin/budgetStore'
import { adminScenario } from '@/mocks/adminMock'
import type { Plan, PlanId } from '@/types/billing.types'

/**
 * Bảng gói duy nhất của backend giả (spec 019 mục 2). Giá, thuế, hạn mức là minh họa.
 * Đọc qua `plans()`: hạn mức ngày của gói Miễn phí là số quản trị đã lưu ở trang Ngân sách.
 */
export const PLANS: Record<PlanId, Plan> = {
  FREE: { id: 'FREE', perDay: 5, perCycle: 30, netVnd: 0, taxVnd: 0 },
  PERSONAL: { id: 'PERSONAL', perDay: 20, perCycle: 150, netVnd: 270_000, taxVnd: 27_000 },
  PRO: { id: 'PRO', perDay: 50, perCycle: 400, netVnd: 640_000, taxVnd: 64_000 },
}

/** Bảng gói đang áp dụng. Chưa đặt ngân sách thì gói Miễn phí giữ số ở bảng trên. */
export function plans(): Record<PlanId, Plan> {
  const perDay = currentBudget(adminScenario() === 'no-budget')?.userAnalysesPerDay
  return { ...PLANS, FREE: { ...PLANS.FREE, perDay: perDay ?? PLANS.FREE.perDay } }
}

export const priceOf = (plan: Plan) => plan.netVnd + plan.taxVnd
export const priceOfId = (id: PlanId) => priceOf(PLANS[id])
