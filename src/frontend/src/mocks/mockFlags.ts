import { SCENES, type Scene } from './billing/sample'

/** Lịch sử dùng: usage-history (tổng hợp), usage-entries (sổ và CSV); usage giữ nghĩa cũ. */
export function failing(block: string): boolean {
  try {
    return (localStorage.getItem('bfn.mock.fail') ?? '')
      .split(',')
      .some((value) => value.trim() === block)
  } catch {
    return false
  }
}

/** Tình huống gói và sử dụng: paid, free, out, late, ending, pending, fresh. null khi không đặt. */
export function billingScene(): Scene | null {
  try {
    const value = localStorage.getItem('bfn.mock.billing')
    return SCENES.find((scene) => scene === value) ?? null
  } catch {
    return null
  }
}

/** Hướng dẫn AI: conflict (người khác vừa lưu), no-budget (hết ngân sách tháng). */
export function guideScene(): 'conflict' | 'no-budget' | null {
  try {
    const value = localStorage.getItem('bfn.mock.guide')
    return value === 'conflict' || value === 'no-budget' ? value : null
  } catch {
    return null
  }
}
