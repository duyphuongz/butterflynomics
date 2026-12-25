import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ReadError } from '@/components/common/ReadError'
import { Button } from '@/components/ui/button'
import { useBillingContent } from '@/features/billing/content'
import { useLanguage } from '@/hooks/useLanguage'
import { useResource } from '@/hooks/useResource'
import { request } from '@/services/api/client'
import type { PlanId } from '@/types/billing.types'

type Session = { kind?: 'CARD'; plan: PlanId; amountVnd: number }
type Outcome = 'PAY' | 'DECLINE' | 'CANCEL' | 'SLOW'
const copy = {
  vi: {
    title: 'Cổng thanh toán giả lập',
    note: 'Đây là trang giả lập, không nhập thông tin thẻ.',
    item: 'Nội dung',
    amount: 'Số tiền',
    choices: [
      'Giả lập trả thành công',
      'Giả lập bị từ chối',
      'Đóng trang không trả',
      'Xác nhận về chậm',
    ],
    failed: 'Không xử lý được, hãy thử lại.',
  },
  en: {
    title: 'Simulated payment gateway',
    note: 'This is a simulation. Do not enter card details.',
    item: 'Description',
    amount: 'Amount',
    choices: [
      'Simulate successful payment',
      'Simulate decline',
      'Close without paying',
      'Delayed confirmation',
    ],
    failed: 'Could not process. Try again.',
  },
}
const cardText = (vi: boolean) =>
  vi ? 'Hôm nay không thu tiền. Đây là trang giả lập.' : 'No charge today. This is a simulation.'
export function MockCheckout() {
  const { sessionId = '' } = useParams()
  const path = `/mock-gateway/${encodeURIComponent(sessionId)}`
  const session = useResource(() => request<Session>(path))
  const navigate = useNavigate()
  const c = useBillingContent()
  const t = copy[useLanguage()]
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  async function choose(outcome: Outcome) {
    if (busy) return
    setBusy(true)
    setFailed(false)
    try {
      const result = await request<{ returnUrl: string }>(path, {
        method: 'POST',
        body: { outcome },
      })
      navigate(result.returnUrl, { replace: true })
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold">{t.title}</h1>
      <p>{t.note}</p>
      {session.error !== undefined && <ReadError error={session.error} reload={session.reload} />}
      {session.status === 'loading' && <div aria-busy="true" />}
      {session.data?.kind === 'CARD' && (
        <>
          <p>{cardText(t === copy.vi)}</p>
          <div className="flex gap-2">
            <Button disabled={busy} onClick={() => void choose('PAY')}>
              {t === copy.vi ? 'Lưu thẻ mới' : 'Save new card'}
            </Button>
            <Button variant="outline" disabled={busy} onClick={() => void choose('CANCEL')}>
              {t === copy.vi ? 'Hủy' : 'Cancel'}
            </Button>
          </div>
        </>
      )}
      {session.data && session.data.kind !== 'CARD' && (
        <>
          <dl className="rounded-lg border p-4">
            <dt>{t.item}</dt>
            <dd>{c.planTitle(c.plans[session.data.plan])}</dd>
            <dt>{t.amount}</dt>
            <dd>{c.money(session.data.amountVnd)}</dd>
          </dl>
          <div className="flex flex-wrap gap-2">
            {(['PAY', 'DECLINE', 'CANCEL', 'SLOW'] as const).map((outcome, i) => (
              <Button
                key={outcome}
                disabled={busy}
                variant={i ? 'outline' : 'default'}
                onClick={() => void choose(outcome)}
              >
                {t.choices[i]}
              </Button>
            ))}
          </div>
        </>
      )}
      {failed && <p role="alert">{t.failed}</p>}
    </main>
  )
}
