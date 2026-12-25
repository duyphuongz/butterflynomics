import { adminRequest } from '@/features/admin/services/adminApi'
import type { PricesData } from '@/types/price.types'
export const getPrices = () => adminRequest<PricesData>('costs/prices')
export const savePrice = (model: string, inputUsd: number, outputUsd: number, from: string) =>
  adminRequest<PricesData>('costs/prices/' + encodeURIComponent(model), {
    method: 'PUT',
    body: { inputUsd, outputUsd, from },
  })
export const saveInvoice = (month: string, actualUsd: number) =>
  adminRequest<PricesData>('costs/invoices/' + encodeURIComponent(month), {
    method: 'PUT',
    body: { actualUsd },
  })
