import { failing } from '@/mocks/mockFlags'
import { fail, ok, unavailable } from '@/mocks/responses'
import type { Buyer } from '@/types/billing.types'
import type { BillingRecord } from './ledger'

export function invoiceResponse(
  method: string,
  path: string,
  body: Record<string, unknown>,
  record: BillingRecord,
): Response | null {
  if (path === '/api/me/invoices' && method === 'GET') {
    if (failing('invoices')) return unavailable()
    return ok({ items: [...record.sub.invoices].sort((a, b) => b.at.localeCompare(a.at)) })
  }
  if (path.startsWith('/api/me/invoices/') && method === 'GET') {
    if (failing('invoices')) return unavailable()
    const id = decodeURIComponent(path.slice('/api/me/invoices/'.length))
    const invoice = record.sub.invoices.find((item) => item.id === id)
    return invoice ? ok(invoice) : fail(404, 'NOT_FOUND', 'Invoice not found')
  }
  if (path !== '/api/me/billing/buyer' || !['GET', 'PUT'].includes(method)) return null
  if (failing('buyer')) return unavailable()
  if (method === 'GET') return ok(record.sub.buyer)

  const { kind, name, email, taxId, address } = body
  const issues: { field: string; message: string }[] = []
  if (kind !== 'PERSON' && kind !== 'COMPANY')
    issues.push({ field: 'kind', message: 'invalid kind' })
  if (typeof name !== 'string' || !name.trim()) issues.push({ field: 'name', message: 'required' })
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    issues.push({ field: 'email', message: 'invalid email' })
  if (kind === 'COMPANY' && (typeof taxId !== 'string' || !/^\d{10}(?:-\d{3})?$/.test(taxId)))
    issues.push({ field: 'taxId', message: 'invalid tax ID' })
  if (kind === 'COMPANY' && (typeof address !== 'string' || !address.trim()))
    issues.push({ field: 'address', message: 'required' })
  if (issues.length) return fail(400, 'VALIDATION_FAILED', 'Invalid data', issues)
  record.sub.buyer = {
    kind,
    name,
    email,
    taxId: kind === 'PERSON' ? '' : taxId,
    address: kind === 'PERSON' ? '' : address,
  } as Buyer
  return ok(record.sub.buyer)
}
