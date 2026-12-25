import type { Invoice, ModelPrice, PriceRow, PricesData } from '@/types/price.types'
import { fail, ok, unavailable } from '@/mocks/responses'
import { failing } from '@/mocks/mockFlags'

const key = 'bfn.mock.prices.v1'

/** `bfn.mock.prices` = `missing`: một model đang dùng chưa có giá, để thử cảnh báo. Kho riêng. */
function missing() {
  try {
    return localStorage.getItem('bfn.mock.prices') === 'missing'
  } catch {
    return false
  }
}
const storeKey = () => key + (missing() ? '.missing' : '')
type Store = { schema: 1; prices: PriceRow[]; invoices: Invoice[]; history: PricesData['history'] }
const initial = (): Store => ({
  schema: 1,
  prices: [
    {
      model: 'big',
      price: { model: 'big', inputUsd: 2, outputUsd: 12, from: '2026-12-01' },
      next: null,
      week: { input: 0.52, output: 0.107 },
    },
    {
      model: 'mid',
      price: { model: 'mid', inputUsd: 1, outputUsd: 6, from: '2026-12-01' },
      next: null,
      week: { input: 0, output: 0 },
    },
    {
      model: 'lite',
      price: missing()
        ? null
        : { model: 'lite', inputUsd: 0.3, outputUsd: 2.5, from: '2026-12-01' },
      next: null,
      week: { input: 2, output: 0.416 },
    },
  ],
  invoices: [
    { month: '2026-11', computedUsd: 9.8, actualUsd: null },
    { month: '2026-10', computedUsd: 6.45, actualUsd: 6.58 },
    { month: '2026-09', computedUsd: 4.1, actualUsd: 4.72 },
  ],
  history: [],
})
let memory: string | null = null
function read(): Store {
  try {
    const raw = memory ?? localStorage.getItem(storeKey())
    if (raw) {
      const value: unknown = JSON.parse(raw)
      if (
        value &&
        typeof value === 'object' &&
        'schema' in value &&
        value.schema === 1 &&
        'prices' in value &&
        Array.isArray(value.prices) &&
        'invoices' in value &&
        Array.isArray(value.invoices)
      )
        return value as Store
    }
  } catch {
    /* storage unavailable */
  }
  return initial()
}
function write(store: Store) {
  const raw = JSON.stringify(store)
  try {
    localStorage.setItem(storeKey(), raw)
    memory = null
  } catch {
    memory = raw
  }
}
export function pricesData(empty = false): PricesData {
  const store = empty ? { prices: [], invoices: [] } : read()
  const today = new Date().toISOString().slice(0, 10)
  const prices = store.prices.map((row) =>
    row.next && row.next.from <= today ? { ...row, price: row.next, next: null } : row,
  )
  return {
    prices,
    invoices: store.invoices,
    unpricedModels: prices.filter((row) => !row.price).map((row) => row.model),
    otherApis: empty
      ? []
      : [
          { id: 'tinyfish', description: 'tinyfish' },
          { id: 'sec', description: 'sec' },
          { id: 'price', description: 'price' },
        ],
    history: 'history' in store && Array.isArray(store.history) ? store.history : [],
  }
}
const validMoney = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
export function pricesRequest(
  method: string,
  path: string,
  body: Record<string, unknown>,
  empty: boolean,
): Response {
  if (failing(method === 'GET' ? 'prices' : 'prices-save')) return unavailable()
  if (method === 'GET' && path === '/api/admin/costs/prices') return ok(pricesData(empty))
  const store = read()
  const model = /^\/api\/admin\/costs\/prices\/([^/]+)$/.exec(path)
  if (method === 'PUT' && model) {
    const row = empty
      ? undefined
      : store.prices.find((item) => item.model === decodeURIComponent(model[1]))
    if (!row) return fail(404, 'NOT_FOUND', 'Model not found')
    const today = new Date().toISOString().slice(0, 10)
    if (
      !validMoney(body.inputUsd) ||
      !validMoney(body.outputUsd) ||
      typeof body.from !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(body.from) ||
      !Number.isFinite(Date.parse(body.from)) ||
      new Date(body.from).toISOString().slice(0, 10) !== body.from ||
      body.from < today
    )
      return fail(400, 'VALIDATION_FAILED', 'Invalid price')
    const price: ModelPrice = {
      model: row.model,
      inputUsd: body.inputUsd,
      outputUsd: body.outputUsd,
      from: body.from,
    }
    const before = row.price
    if (body.from === today) {
      row.price = price
      row.next = null
    } else row.next = price
    store.history = [
      { model: row.model, at: new Date().toISOString(), price, before },
      ...(store.history ?? []),
    ]
    write(store)
    return ok(pricesData())
  }
  const invoice = /^\/api\/admin\/costs\/invoices\/([^/]+)$/.exec(path)
  if (method === 'PUT' && invoice) {
    const row = empty ? undefined : store.invoices.find((item) => item.month === invoice[1])
    if (!row) return fail(404, 'NOT_FOUND', 'Invoice not found')
    if (!validMoney(body.actualUsd)) return fail(400, 'VALIDATION_FAILED', 'Invalid invoice')
    row.actualUsd = body.actualUsd
    write(store)
    return ok(pricesData())
  }
  return fail(404, 'NOT_FOUND', 'Not found')
}
