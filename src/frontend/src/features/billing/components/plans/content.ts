import { useLanguage } from '@/hooks/useLanguage'
import type { PlanId } from '@/types/billing.types'

// Chữ của màn "Các gói" và các trạng thái gói (spec 019, phiên 18).

const vi = {
  tab: 'Các gói',
  about: {
    FREE: 'Đọc thử, thỉnh thoảng phân tích một bài',
    PERSONAL: 'Theo dõi chính sách mỗi ngày',
    PRO: 'Phân tích nhiều bài cho công việc',
  } as Record<PlanId, string>,
  inUse: 'Đang dùng',
  perMonth: 'mỗi tháng',
  includesTax: (tax: string) => `Gồm ${tax} thuế`,
  noCard: 'Không cần thẻ',
  perCycle: (count: number) => `${count} lượt mỗi kỳ`,
  perDay: (count: number) => `Tối đa ${count} lượt mỗi ngày`,
  perTurn: (amount: string) => `Khoảng ${amount} mỗi lượt nếu dùng hết`,
  noAutoPaid: 'Không tự chuyển sang trả phí',
  closedPlan: 'Hiện không gửi được bài ở gói này',
  yours: 'Gói của bạn',
  scheduledFrom: (date: string) => `Đã hẹn từ ${date}`,
  cancelPaid: 'Hủy gói trả phí',
  upTo: (name: string) => `Nâng lên ${name}`,
  downTo: (name: string) => `Chuyển về ${name}`,
  lockedLate: 'Trả tiền kỳ mới trước rồi mới đổi gói được.',
  lockedPending: 'Đợi xác nhận tiền xong rồi mới đổi gói được.',

  everyTitle: 'Gói nào cũng có',
  everyNote: 'Trả tiền là để có thêm lượt, không phải để xem phần bị giấu.',
  every: [
    'Báo cáo đầy đủ, có bằng chứng và nguồn cho từng câu',
    'Độ phủ dữ liệu và mục "Điều gì có thể làm phân tích này sai"',
    'Bản đồ lan truyền và Giả định',
    'Sổ dự đoán và Kiểm chứng, công khai cho mọi người',
    'Lịch sử dùng, tải CSV, tự giới hạn lượt',
  ],
  rulesTitle: 'Đổi và hủy gói',
  rules: [
    ['Nâng gói', 'Có ngay, lượt còn lại được chuyển sang'],
    ['Chuyển về gói thấp hơn', 'Từ kỳ sau, hôm nay không thu tiền'],
    ['Hủy', 'Dùng tiếp tới hết kỳ, không thu thêm'],
    ['Sau khi hủy', 'Vẫn đọc được mọi báo cáo và hóa đơn'],
    ['Đổi giá', 'Báo trước 30 ngày, không áp dụng giữa kỳ'],
  ],

  cancelTitle: (name: string) => `Hủy gói ${name}?`,
  upTitle: (name: string) => `Nâng lên gói ${name}?`,
  downTitle: (name: string) => `Chuyển về gói ${name}?`,
  upAbout: 'Kiểm tra số tiền trước khi sang trang thanh toán.',
  laterAbout: 'Hôm nay không có gì thay đổi và không thu tiền.',
  payToday: 'Hôm nay trả',
  newCycle: 'Kỳ mới',
  turnsNewCycle: 'Lượt có trong kỳ mới',
  carrySum: (plan: number, carried: number) =>
    `${plan} + ${carried} chuyển sang = ${plan + carried}`,
  perDayRow: 'Mỗi ngày',
  dayChange: (from: number, to: number) => `${from} → ${to} lượt`,
  nextCharge: 'Lần thu sau',
  chargeAt: (amount: string, date: string) => `${amount}, ngày ${date}`,
  useUntil: (name: string) => `Dùng gói ${name} tới hết`,
  perCycleRow: 'Lượt mỗi kỳ',
  cycleChange: (from: number, to: number, date: string) => `${from} → ${to}, từ ${date}`,
  none: 'Không có',
  upNote: (date: string) =>
    `Tự gia hạn mỗi tháng. Hủy lúc nào cũng được, trước ${date} thì không bị thu tiếp.`,
  cancelNote:
    'Báo cáo, lịch sử và hóa đơn vẫn còn. Tiền kỳ này không hoàn lại. Đổi ý thì bấm "Giữ gói" trước ngày đó.',
  downNote: 'Đổi ý thì bấm "Giữ gói" trước ngày đó.',
  keepIt: 'Không hủy nữa',
  back: 'Quay lại',
  toCheckout: 'Tới trang thanh toán',
  doCancel: 'Hủy gói',
  doSchedule: 'Hẹn đổi gói',
  quoteExpired: 'Báo giá đã quá hạn. Đã lấy giá mới, bạn xem lại rồi bấm tiếp.',
  planLocked: 'Chưa đổi gói được vì đang có khoản tiền chờ xử lý. Đóng hộp này để xem.',
  actionFailed: 'Không làm được lúc này, chưa có gì thay đổi. Thử lại sau ít phút.',

  cancelled: (date: string) => `Đã hủy gói. Bạn dùng tiếp tới hết ${date}.`,
  scheduled: (name: string, date: string) => `Đã hẹn đổi sang gói ${name} từ ${date}.`,
  kept: (name: string) => `Đã giữ gói ${name}.`,

  payNow: 'Trả ngay',
  keep: (name: string) => `Giữ gói ${name}`,
  seePlans: 'Xem các gói',
  changePlan: 'Đổi gói',
  paid: (name: string) => `Đã nhận tiền. Bạn đang dùng gói ${name}.`,
  declined: 'Thẻ bị từ chối. Bạn chưa mất tiền, gói giữ nguyên.',
  overdueText: (code: string, time: string) =>
    `Đã hơn 15 phút chưa có xác nhận. Hệ thống đang hỏi lại cổng thanh toán. Đừng trả thêm lần nữa. Nếu tiền đã bị trừ, giữ mã giao dịch ${code}, trả lúc ${time}, để đối chiếu.`,
  checkAgain: 'Kiểm tra lại',
  closedTitle: 'Gói Miễn phí đang không nhận bài',
  closedText: 'Bạn vẫn đọc được mọi báo cáo đã có.',
  closedToday: 'Gói không có lượt mỗi ngày',
}

const en: typeof vi = {
  tab: 'Plans',
  about: {
    FREE: 'Try it out, analyze an article now and then',
    PERSONAL: 'Follow policy every day',
    PRO: 'Analyze many articles for work',
  },
  inUse: 'Current',
  perMonth: 'per month',
  includesTax: (tax) => `Includes ${tax} tax`,
  noCard: 'No card needed',
  perCycle: (count) => `${count} analyses per cycle`,
  perDay: (count) => `Up to ${count} analyses a day`,
  perTurn: (amount) => `About ${amount} per analysis if you use them all`,
  noAutoPaid: 'Never switches to paid on its own',
  closedPlan: 'This plan cannot submit articles right now',
  yours: 'Your plan',
  scheduledFrom: (date) => `Scheduled from ${date}`,
  cancelPaid: 'Cancel paid plan',
  upTo: (name) => `Upgrade to ${name}`,
  downTo: (name) => `Switch down to ${name}`,
  lockedLate: 'Pay for the new cycle first, then you can change plans.',
  lockedPending: 'Wait for the payment confirmation before changing plans.',

  everyTitle: 'Every plan includes',
  everyNote: 'Paying buys more analyses, never access to hidden content.',
  every: [
    'Full reports, with evidence and a source for every sentence',
    'Data coverage and "What could make this analysis wrong"',
    'Propagation map and Scenarios',
    'Prediction ledger and Validation, public to everyone',
    'Usage history, CSV download, your own daily limit',
  ],
  rulesTitle: 'Changing and cancelling',
  rules: [
    ['Upgrade', 'Applies right away, unused analyses carry over'],
    ['Switch to a lower plan', 'From the next cycle, nothing charged today'],
    ['Cancel', 'Keep the plan until the cycle ends, no more charges'],
    ['After cancelling', 'Reports and invoices stay readable'],
    ['Price changes', 'Announced 30 days ahead, never mid-cycle'],
  ],

  cancelTitle: (name) => `Cancel the ${name} plan?`,
  upTitle: (name) => `Upgrade to the ${name} plan?`,
  downTitle: (name) => `Switch to the ${name} plan?`,
  upAbout: 'Check the amounts before going to the payment page.',
  laterAbout: 'Nothing changes today and nothing is charged.',
  payToday: 'You pay today',
  newCycle: 'New cycle',
  turnsNewCycle: 'Analyses in the new cycle',
  carrySum: (plan, carried) => `${plan} + ${carried} carried over = ${plan + carried}`,
  perDayRow: 'Per day',
  dayChange: (from, to) => `${from} → ${to} analyses`,
  nextCharge: 'Next charge',
  chargeAt: (amount, date) => `${amount} on ${date}`,
  useUntil: (name) => `${name} plan stays through`,
  perCycleRow: 'Analyses per cycle',
  cycleChange: (from, to, date) => `${from} → ${to} from ${date}`,
  none: 'None',
  upNote: (date) =>
    `Renews monthly. Cancel any time; cancel before ${date} to avoid the next charge.`,
  cancelNote:
    'Reports, history and invoices stay. This cycle is not refunded. Changed your mind? Press "Keep plan" before that date.',
  downNote: 'Changed your mind? Press "Keep plan" before that date.',
  keepIt: 'Do not cancel',
  back: 'Back',
  toCheckout: 'Go to payment page',
  doCancel: 'Cancel plan',
  doSchedule: 'Schedule the change',
  quoteExpired: 'The quote expired. We fetched a new one, review it and continue.',
  planLocked: 'The plan cannot change while a payment is outstanding. Close this dialog to see it.',
  actionFailed: 'That did not work and nothing changed. Try again in a few minutes.',

  cancelled: (date) => `Plan cancelled. You keep it through ${date}.`,
  scheduled: (name, date) => `You move to the ${name} plan from ${date}.`,
  kept: (name) => `You are keeping the ${name} plan.`,

  payNow: 'Pay now',
  keep: (name) => `Keep ${name} plan`,
  seePlans: 'See plans',
  changePlan: 'Change plan',
  paid: (name) => `Payment received. You are on the ${name} plan.`,
  declined: 'The card was declined. You were not charged and the plan is unchanged.',
  overdueText: (code, time) =>
    `No confirmation after 15 minutes. We are asking the payment provider again. Do not pay again. If money left your account, keep transaction code ${code}, paid at ${time}, for reconciliation.`,
  checkAgain: 'Check again',
  closedTitle: 'The Free plan is not taking articles right now',
  closedText: 'You can still read every report you have.',
  closedToday: 'The plan has no daily analyses',
}

export const plansContent = { vi, en }
export type PlansCopy = typeof vi

export function usePlansContent() {
  return plansContent[useLanguage()]
}
