export type ModelPrice = { model: string; inputUsd: number; outputUsd: number; from: string }
export type PriceRow = {
  model: string
  price: ModelPrice | null
  next: ModelPrice | null
  week: { input: number; output: number }
}
export type Invoice = { month: string; computedUsd: number; actualUsd: number | null }
export type PricesData = {
  prices: PriceRow[]
  unpricedModels: string[]
  invoices: Invoice[]
  otherApis: { id: string; description: string }[]
  history: { model: string; at: string; price: ModelPrice; before: ModelPrice | null }[]
}
