import { useState } from 'react'
import type { PricesData } from '@/types/price.types'

/** Gửi một lần, khóa nút trong lúc gửi; lỗi thì hộp thoại giữ nguyên số đã nhập. */
export function useSave(onDone: (data: PricesData) => void) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  async function save(send: () => Promise<PricesData>) {
    if (busy) return
    setBusy(true)
    setFailed(false)
    try {
      onDone(await send())
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }
  return { busy, failed, save }
}
