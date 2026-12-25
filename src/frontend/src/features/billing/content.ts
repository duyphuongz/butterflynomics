import { useLanguage } from '@/hooks/useLanguage'
import type { PlanId, UsageOutcome } from '@/types/billing.types'

// Chữ của "Gói và sử dụng". Giá, thuế và hạn mức là minh họa.

type Outcomes = Record<UsageOutcome | 'PROCESSING', string>

const vi = {
  title: 'Gói và sử dụng',
  priceNote: 'Giá, thuế và hạn mức là minh họa, chưa phải giá bán thật.',
  overview: 'Tổng quan',
  money: (amount: number) => `${amount.toLocaleString('vi-VN')}đ`,
  plans: { FREE: 'Miễn phí', PERSONAL: 'Cá nhân', PRO: 'Chuyên sâu' } as Record<PlanId, string>,
  planTitle: (name: string) => `Gói ${name}`,
  currentPlan: 'Gói hiện tại',
  cycleNote: (from: string, to: string) => `Kỳ này từ ${from} tới hết ${to}.`,
  onFree: 'Đang tạm dùng hạn mức Miễn phí.',

  leftToday: 'Còn dùng được hôm nay',
  resetNote: (time: string) => `Có lượt mới lúc ${time}`,
  newFrom: (date: string) => `Có lượt mới từ ${date}`,
  used: (used: number, total: number) => `Đã dùng ${used}/${total}`,
  leftCycle: 'Còn lại trong kỳ',
  daysLeft: (days: number) => (days > 0 ? `Còn ${days} ngày` : 'Ngày cuối của kỳ'),
  nextCharge: 'Lần thu kế tiếp',
  waitingPayment: 'Đang chờ trả',
  onDate: (date: string) => `Ngày ${date}`,
  noCharge: 'Không có',
  withTax: 'Đã gồm thuế',
  noAutoCharge: 'Không tự thu tiền',
  totalPaid: 'Đã trả từ trước tới nay',
  invoices: (count: number) => `${count} hóa đơn`,
  noRefunds: 'Không tính tiền đã hoàn',

  usage: 'Mức dùng',
  today: 'Hôm nay',
  thisCycle: 'Kỳ này',
  unit: 'lượt',
  dayNote: (time: string) => `Một ngày tính từ ${time} tới ${time} hôm sau.`,
  selfNote: (limit: number, max: number) => `Bạn tự giới hạn ${limit} lượt. Gói cho tối đa ${max}.`,
  noForecast: 'Chưa đủ dữ liệu để đoán mức dùng cuối kỳ.',
  runOut: 'Với mức dùng 7 ngày qua, bạn sẽ hết lượt trước khi kỳ kết thúc',
  forecast: (count: number) =>
    `Với mức dùng 7 ngày qua, tới cuối kỳ bạn dùng khoảng ${count} lượt.`,
  usedUp: 'Bạn đã dùng hết lượt của kỳ này.',
  carried: (plan: number, carried: number) =>
    `Kỳ này gồm ${plan} lượt của gói và ${carried} lượt chuyển từ gói cũ.`,

  upcoming: 'Sắp tới',
  timeToday: (time: string) => `${time} hôm nay`,
  timeTomorrow: (time: string) => `${time} ngày mai`,
  dayReset: (limit: number) => `Lượt trong ngày trở lại ${limit}`,
  dayResetNote: 'Lượt hôm nay chưa dùng vẫn nằm trong số lượt của kỳ.',
  retryCharge: (amount: string) => `Thu lại ${amount}`,
  fromCard: (last4: string) => `Từ thẻ •••• ${last4}.`,
  whenPaid: 'Khi trả xong',
  whenPaidTitle: (plan: string) => `Có ngay hạn mức gói ${plan}`,
  whenPaidNote: (count: number, from: string) =>
    `${count} lượt cho kỳ này, trừ số đã dùng từ ${from}.`,
  charge: (amount: string, plan: string) => `Thu ${amount} cho gói ${plan}`,
  chargeNote: (last4: string) => `Từ thẻ •••• ${last4}. Hủy trước ngày này thì không bị thu.`,
  refill: (count: number) => `Có ${count} lượt mới`,
  noCarry: 'Lượt chưa dùng của kỳ cũ không cộng sang.',

  recent: 'Dùng gần đây',
  recentCaption: 'Năm lần dùng gần nhất',
  noUsage: 'Bạn chưa phân tích bài nào.',
  post: 'Bài',
  result: 'Kết quả',
  turns: 'Lượt',
  notCharged: 'Không trừ',
  refunded: 'Đã hoàn',
  outcomes: {
    COMPLETED: 'Có báo cáo',
    NOT_POLICY_NEWS: 'Không phải tin chính sách',
    FETCH_FAILED: 'Không đọc được link',
    INTERNAL: 'Hệ thống lỗi',
    STOPPED: 'Quản trị viên dừng',
    REUSED: 'Mở lại báo cáo cũ',
    PROCESSING: 'Đang phân tích',
  } as Outcomes,

  reminders: 'Nhắc nhở và giới hạn',
  remindersNote: 'Báo qua chuông ở đầu trang.',
  notifyNear: 'Khi đã dùng 80% lượt của kỳ',
  notifyOut: 'Khi hết lượt trong ngày hoặc trong kỳ',
  notifyBefore: 'Trước khi thu tiền 3 ngày',
  alwaysNotify: 'Thu tiền lỗi, đã nhận tiền và hoàn tiền thì luôn báo.',
  reminderSaved: 'Đã lưu nhắc nhở.',
  limitLabel: 'Tự giới hạn mỗi ngày',
  limitHelp: (max: number) => `Để trống nếu muốn dùng đủ ${max} lượt của gói.`,
  limitError: (max: number) => `Nhập số từ 1 tới ${max}, hoặc để trống.`,
  save: 'Lưu',
  limitSaved: (limit: number) => `Đã giới hạn ${limit} lượt mỗi ngày.`,
  limitCleared: 'Đã bỏ giới hạn riêng.',
  saveFailed: 'Không lưu được, cài đặt giữ như cũ. Thử lại sau ít phút.',

  pendingTitle: (plan: string) => `Đang chờ xác nhận tiền cho gói ${plan}`,
  pendingText: 'Thường mất dưới 1 phút. Đừng trả thêm lần nữa, gói sẽ tự đổi khi có xác nhận.',
  lateTitle: (amount: string) => `Chưa thu được ${amount} cho kỳ mới`,
  lateText: (last4: string, first: string, second: string, end: string) =>
    `Ngân hàng từ chối thẻ •••• ${last4}. Hệ thống thu lại ngày ${first} và ${second}. Trong lúc chờ, bạn dùng hạn mức Miễn phí. Sau ${end} gói chuyển về Miễn phí.`,
  scheduledTitle: (date: string, plan: string) => `Từ ${date}, bạn chuyển sang gói ${plan}`,
  scheduledText: (end: string, plan: string, after: string) =>
    `Tới hết ${end} vẫn dùng đủ gói ${plan}. ${after}`,
  noMoreCharge: 'Không thu thêm lần nào.',
  chargeOn: (date: string, amount: string) => `Ngày ${date} thu ${amount}.`,
  selfTitle: 'Đã chạm giới hạn bạn tự đặt',
  selfText: (limit: number) =>
    `Bạn đặt tối đa ${limit} lượt mỗi ngày. Gói vẫn còn lượt hôm nay, đổi giới hạn thì dùng tiếp được.`,
  changeLimit: 'Đổi giới hạn',
  dayTitle: 'Hết lượt hôm nay',
  dayText: (when: string) => `Lượt mới có lúc ${when}. Bạn vẫn đọc được mọi báo cáo đã có.`,
  cycleTitle: 'Hết lượt của kỳ này',
  cycleText: (date: string) => `Lượt mới có từ ${date}. Bạn vẫn đọc được mọi báo cáo đã có.`,

  reused: 'Bạn đã có báo cáo cho link này. Hệ thống mở lại báo cáo cũ và không trừ lượt.',
}

const en: typeof vi = {
  title: 'Plan and usage',
  priceNote: 'Prices, tax and limits are illustrative, not real selling prices.',
  overview: 'Overview',
  money: (amount) => `${amount.toLocaleString('en-US')} VND`,
  plans: { FREE: 'Free', PERSONAL: 'Personal', PRO: 'Professional' },
  planTitle: (name) => `${name} plan`,
  currentPlan: 'Current plan',
  cycleNote: (from, to) => `This cycle runs from ${from} through ${to}.`,
  onFree: 'Free limits apply for now.',

  leftToday: 'Left to use today',
  resetNote: (time) => `Resets at ${time}`,
  newFrom: (date) => `New analyses from ${date}`,
  used: (used, total) => `Used ${used}/${total}`,
  leftCycle: 'Left this cycle',
  daysLeft: (days) =>
    days > 0 ? `${days} ${days === 1 ? 'day' : 'days'} left` : 'Last day of the cycle',
  nextCharge: 'Next charge',
  waitingPayment: 'Awaiting payment',
  onDate: (date) => `On ${date}`,
  noCharge: 'None',
  withTax: 'Tax included',
  noAutoCharge: 'No automatic charge',
  totalPaid: 'Paid so far',
  invoices: (count) => `${count} ${count === 1 ? 'invoice' : 'invoices'}`,
  noRefunds: 'Refunded amounts excluded',

  usage: 'Usage',
  today: 'Today',
  thisCycle: 'This cycle',
  unit: 'analyses',
  dayNote: (time) => `A day runs from ${time} to ${time} the next day.`,
  selfNote: (limit, max) => `You set a limit of ${limit}. The plan allows up to ${max}.`,
  noForecast: 'Not enough data to estimate usage at the end of the cycle.',
  runOut: 'At your pace over the last 7 days, you will run out before the cycle ends',
  forecast: (count) =>
    `At your pace over the last 7 days, you will use about ${count} by the end of the cycle.`,
  usedUp: 'You have used every analysis in this cycle.',
  carried: (plan, carried) =>
    `This cycle includes ${plan} analyses from the plan and ${carried} carried over from the old plan.`,

  upcoming: 'Coming up',
  timeToday: (time) => `${time} today`,
  timeTomorrow: (time) => `${time} tomorrow`,
  dayReset: (limit) => `Daily allowance returns to ${limit}`,
  dayResetNote: 'What you do not use today stays in the cycle allowance.',
  retryCharge: (amount) => `Retry charge of ${amount}`,
  fromCard: (last4) => `From card •••• ${last4}.`,
  whenPaid: 'Once paid',
  whenPaidTitle: (plan) => `${plan} limits apply right away`,
  whenPaidNote: (count, from) =>
    `${count} analyses for this cycle, minus those used since ${from}.`,
  charge: (amount, plan) => `Charge ${amount} for the ${plan} plan`,
  chargeNote: (last4) => `From card •••• ${last4}. Cancel before this date to avoid the charge.`,
  refill: (count) => `${count} new analyses`,
  noCarry: 'Unused analyses do not carry over.',

  recent: 'Recent usage',
  recentCaption: 'Five most recent uses',
  noUsage: 'You have not analyzed any article yet.',
  post: 'Article',
  result: 'Result',
  turns: 'Count',
  notCharged: 'Not charged',
  refunded: 'Refunded',
  outcomes: {
    COMPLETED: 'Report ready',
    NOT_POLICY_NEWS: 'Not policy news',
    FETCH_FAILED: 'Could not read the link',
    INTERNAL: 'System error',
    STOPPED: 'Stopped by an administrator',
    REUSED: 'Opened an earlier report',
    PROCESSING: 'Analyzing',
  },

  reminders: 'Reminders and limits',
  remindersNote: 'Sent to the bell at the top of the page.',
  notifyNear: 'When 80% of the cycle allowance is used',
  notifyOut: 'When the daily or cycle allowance runs out',
  notifyBefore: '3 days before a charge',
  alwaysNotify: 'Failed charges, received payments and refunds are always reported.',
  reminderSaved: 'Reminders saved.',
  limitLabel: 'Your own daily limit',
  limitHelp: (max) => `Leave empty to use all ${max} analyses in the plan.`,
  limitError: (max) => `Enter a number from 1 to ${max}, or leave it empty.`,
  save: 'Save',
  limitSaved: (limit) => `Limited to ${limit} analyses a day.`,
  limitCleared: 'Your own limit is removed.',
  saveFailed: 'Could not save, settings are unchanged. Try again in a few minutes.',

  pendingTitle: (plan) => `Waiting for payment confirmation for the ${plan} plan`,
  pendingText:
    'This usually takes under 1 minute. Do not pay again, the plan changes once confirmed.',
  lateTitle: (amount) => `The ${amount} charge for the new cycle did not go through`,
  lateText: (last4, first, second, end) =>
    `The bank declined card •••• ${last4}. The charge is retried on ${first} and ${second}. Free limits apply in the meantime. After ${end} the plan becomes Free.`,
  scheduledTitle: (date, plan) => `From ${date} you move to the ${plan} plan`,
  scheduledText: (end, plan, after) => `You keep the full ${plan} plan through ${end}. ${after}`,
  noMoreCharge: 'No further charges.',
  chargeOn: (date, amount) => `${amount} is charged on ${date}.`,
  selfTitle: 'You reached your own limit',
  selfText: (limit) =>
    `You set a maximum of ${limit} a day. The plan still has analyses today, change the limit to continue.`,
  changeLimit: 'Change limit',
  dayTitle: 'No analyses left today',
  dayText: (when) => `New analyses at ${when}. You can still read every report you have.`,
  cycleTitle: 'No analyses left this cycle',
  cycleText: (date) => `New analyses from ${date}. You can still read every report you have.`,

  reused: 'You already have a report for this link. It was opened again and nothing was charged.',
}

export const billingContent = { vi, en }
export type BillingCopy = typeof vi

export function useBillingContent() {
  return billingContent[useLanguage()]
}
