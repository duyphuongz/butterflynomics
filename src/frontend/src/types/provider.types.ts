export type ProviderId = 'gemini' | 'tinyfish' | 'sec' | 'price'
export type LlmTask = 'WRITE' | 'EXTRACT' | 'NEWS_SUMMARY' | 'NEWS_FILTER'

export type ProviderConfig = {
  limits: {
    perMinute: number
    perDay: number
    timeoutSeconds: number
    retries: number
    breakerErrors: number
  }
  newsRefreshMinutes: number | null // chỉ TinyFish
  tasks: Record<
    LlmTask,
    { model: string; backupModel: string | null; maxOutputTokens: number }
  > | null // chỉ Gemini
}
export type ProviderSummary = {
  id: ProviderId
  host: string | null
  status: 'RUNNING' | 'ERROR' | 'PAUSED' | 'NOT_CONFIGURED'
  problem: {
    code: 'KEY_REJECTED' | 'RATE_LIMITED' | 'DAILY_LIMIT' | 'TIMEOUT' | 'UNAVAILABLE'
    at: string
  } | null
  pausedUntil: string | null // null khi PAUSED: tới khi bật lại
  key: { last4: string; source: 'ENV' | 'STORED'; setAt: string | null } | null
  keyRequired: boolean
  callsToday: number
  perDay: number
  lastSuccessAt: string | null
}
export type ProviderDetail = ProviderSummary & {
  version: number
  config: ProviderConfig
  bounds: Record<string, { min: number; max: number }> // tên trường → khoảng cho phép
  models: string[]
  week: { calls: number; failed: number; medianMs: number | null }
  history: ConfigChange[]
}
export type ConfigChange = {
  id: string
  provider: ProviderId
  at: string
  by: string // tên hiển thị, không phải email
  kind: 'CONFIG' | 'KEY' | 'PAUSE' | 'RESUME' | 'AUTO_RESUME'
  version: number | null
  changes: { field: string; from: string | number | null; to: string | number | null }[]
  before: ProviderConfig | null // để khôi phục, chỉ với CONFIG
  keyLast4: string | null
  until: string | null
}

export type ProviderList = { providers: ProviderSummary[]; changes: ConfigChange[] }
export type ProblemCode = NonNullable<ProviderSummary['problem']>['code']
export type ConnectionResult = { ok: boolean; latencyMs: number | null; code: ProblemCode | null }
