import { useLanguage } from '@/hooks/useLanguage'
import type { Invoice } from '@/types/billing.types'

const vi = {
  title: (id: string) => `Hóa đơn ${id}`,
  back: 'Hóa đơn và thanh toán',
  missingTitle: 'Không tìm thấy hóa đơn',
  missing: 'Hóa đơn này không có trong tài khoản của bạn.',
  date: (date: string) => `Ngày ${date}`,
  print: 'In hoặc lưu PDF',
  pay: 'Trả ngay',
  failed: 'Không mở được trang thanh toán. Bạn chưa bị thu tiền, hãy thử lại sau ít phút.',
  details: 'Các khoản',
  line: 'Khoản',
  amount: 'Số tiền',
  plan: (name: string) => `Gói ${name}`,
  cycle: (from: string, to: string) => `Kỳ ${from} – ${to}`,
  tax: 'Thuế (minh họa)',
  total: 'Tổng cộng',
  refund: 'Đã hoàn',
  paid: 'Bạn đã trả',
  due: 'Còn phải trả',
  timeline: 'Diễn biến',
  buyer: 'Xuất cho',
  help: 'Thấy số tiền không đúng? Gửi số hóa đơn này cho chúng tôi để kiểm tra và hoàn lại phần thu nhầm.',
  events: {
    CREATED: 'Tạo hóa đơn',
    DECLINED: 'Thu tiền không thành công',
    PAID: 'Cổng thanh toán xác nhận đã nhận tiền',
    REFUNDED: 'Hoàn tiền',
  } as Record<Invoice['events'][number]['kind'], string>,
}
const en: typeof vi = {
  title: (id) => `Invoice ${id}`,
  back: 'Invoices and payment',
  missingTitle: 'Invoice not found',
  missing: 'This invoice is not in your account.',
  date: (date) => `Dated ${date}`,
  print: 'Print or save as PDF',
  pay: 'Pay now',
  failed: 'Could not open the payment page. You have not been charged, try again in a few minutes.',
  details: 'Line items',
  line: 'Item',
  amount: 'Amount',
  plan: (name) => `${name} plan`,
  cycle: (from, to) => `Cycle ${from} – ${to}`,
  tax: 'Tax (illustrative)',
  total: 'Total',
  refund: 'Refunded',
  paid: 'You paid',
  due: 'Amount due',
  timeline: 'History',
  buyer: 'Issued to',
  help: 'Does the amount look wrong? Send us this invoice number and we will check it and refund any overcharge.',
  events: {
    CREATED: 'Invoice created',
    DECLINED: 'Charge failed',
    PAID: 'The payment gateway confirmed the payment',
    REFUNDED: 'Refunded',
  },
}
export function useInvoiceContent() {
  return { vi, en }[useLanguage()]
}
