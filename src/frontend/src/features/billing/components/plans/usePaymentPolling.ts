import { useEffect } from 'react'
import type { Billing } from '@/types/billing.types'
import { clearPaymentMark, paymentMark } from './redirect'

/** Chỉ hỏi lại khi đang chờ và trang còn hiển thị. */
export function usePaymentPolling(
  billing: Billing | undefined,
  reload: () => void,
  onSettled: () => void,
) {
  const pending = billing?.status === 'PENDING'
  useEffect(() => {
    if (!pending) return
    const tick = () => {
      if (document.visibilityState === 'visible') reload()
    }
    const timer = window.setInterval(tick, 5000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [pending, reload])
  useEffect(() => {
    const mark = paymentMark()
    const payment = billing?.lastPayment
    if (mark === null || !payment || payment.id === mark || payment.status === 'PENDING') return
    clearPaymentMark()
    onSettled()
  }, [billing, onSettled])
}
