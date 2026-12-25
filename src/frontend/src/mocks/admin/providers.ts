import type {
  ConnectionResult,
  ProviderConfig,
  ProviderDetail,
  ProviderId,
  ProviderList,
  ProviderSummary,
} from '@/types/provider.types'
import { providerForError } from '@/utils/providerForError'
import { fail, ok } from '@/mocks/responses'
import type { AdminData } from './data'
import { period } from './metrics'
import {
  boundsFor,
  invalidFields,
  updateConfig,
  logChange,
  loadProviders,
  models,
  providerIds,
  saveProviders,
  type ProviderStore,
} from './providerStore'

const hosts = {
  gemini: 'generativelanguage.googleapis.com',
  tinyfish: 'api.search.tinyfish.ai',
  sec: 'data.sec.gov',
  price: null,
}
const medianMs = { gemini: 6200, tinyfish: 1100, sec: 400, price: 2800 }
const jobs = { tinyfish: 'NEWS_COLLECT', sec: 'SEC_INGEST', price: 'SCORE' }

function scenarioFlag() {
  try {
    return localStorage.getItem('bfn.mock.providers')
  } catch {
    return null
  }
}

function providerUsage(
  data: AdminData,
  id: ProviderId,
  { charges, errors }: ReturnType<typeof period>,
) {
  const failures = errors.filter((e) => providerForError(e.code) === id)
  const failed = failures.reduce((total, e) => total + e.attempts, 0)
  if (id === 'gemini') {
    const today = data.generatedAt.slice(0, 10)
    let daily = 0,
      weekly = 0
    let lastSuccessAt: string | null = null
    for (const charge of charges) {
      weekly += charge.calls
      if (charge.at.startsWith(today)) daily += charge.calls
      if (lastSuccessAt && lastSuccessAt >= charge.at) continue
      if (!failures.some((e) => e.analysisId === charge.runId && e.step === charge.task))
        lastSuccessAt = charge.at
    }
    return { daily, weekly, failed, lastSuccessAt, lastErrorAt: failures[0]?.at }
  }
  // 014 chỉ ghi chi tiết lượt gọi LLM. Các nguồn khác dùng số minh họa của 015.
  const job = data.jobs.find((j) => j.type === jobs[id])
  if (!job) return { daily: 0, weekly: 0, failed: 0, lastSuccessAt: null, lastErrorAt: null }
  const usage = {
    tinyfish: { daily: 870, weekly: 9840, failed: 12 },
    sec: { daily: 214, weekly: 1460, failed: 0 },
    price: { daily: 6, weekly: 412, failed },
  }
  return { ...usage[id], lastSuccessAt: job.lastSucceededAt, lastErrorAt: failures[0]?.at }
}

export function providerDetail(
  data: AdminData,
  id: ProviderId,
  saved: ProviderStore[ProviderId],
  week = period(data, '7d'),
): ProviderDetail {
  const { config, version, history, checks } = saved
  const flag = id === 'gemini' ? scenarioFlag() : null
  const key = flag === 'not-configured' ? null : saved.key
  const { daily, weekly, failed, lastSuccessAt, lastErrorAt } = providerUsage(data, id, week)
  const callsToday = daily + checks.calls
  const perDay = config.limits.perDay
  const paused = saved.paused
  const keyRequired = id !== 'sec'
  let problem: ProviderSummary['problem'] = null
  if (flag === 'key-rejected') problem = { code: 'KEY_REJECTED', at: data.generatedAt }
  else if (callsToday >= perDay) problem = { code: 'DAILY_LIMIT', at: data.generatedAt }
  else if (id === 'price' && lastErrorAt)
    problem = { code: 'TIMEOUT', at: checks.lastFailureAt ?? lastErrorAt }
  const status =
    keyRequired && !key ? 'NOT_CONFIGURED' : paused ? 'PAUSED' : problem ? 'ERROR' : 'RUNNING'
  return {
    id,
    host: hosts[id],
    status,
    problem: status === 'ERROR' ? problem : null,
    pausedUntil: saved.pausedUntil,
    key,
    keyRequired,
    callsToday,
    perDay,
    lastSuccessAt: checks.lastSuccessAt ?? lastSuccessAt,
    version,
    config,
    history: history.toSorted((a, b) => b.at.localeCompare(a.at)),
    bounds: boundsFor(id),
    models: id === 'gemini' ? models : [],
    week: {
      calls: weekly + checks.calls,
      failed: failed + checks.failed,
      medianMs: weekly ? medianMs[id] : checks.lastSuccessAt ? 380 : null,
    },
  }
}

function summary(p: ProviderDetail): ProviderSummary {
  const {
    id,
    host,
    status,
    problem,
    pausedUntil,
    key,
    keyRequired,
    callsToday,
    perDay,
    lastSuccessAt,
  } = p
  return {
    id,
    host,
    status,
    problem,
    pausedUntil,
    key,
    keyRequired,
    callsToday,
    perDay,
    lastSuccessAt,
  }
}

export function providerList(data: AdminData, state: ProviderStore): ProviderList {
  const week = period(data, '7d')
  const details = providerIds.map((id) => providerDetail(data, id, state[id], week))
  return {
    providers: details.map(summary),
    changes: details
      .flatMap((p) => p.history)
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 20),
  }
}

function accepted(key: unknown): key is string {
  return typeof key === 'string' && key.trim().length >= 16 && !key.toLowerCase().includes('sai')
}
function clearScenario() {
  try {
    localStorage.removeItem('bfn.mock.providers')
  } catch {
    /* storage bị chặn */
  }
}

export function providerRequest(
  method: string,
  path: string,
  data: AdminData,
  empty: boolean,
  body: Record<string, unknown> = {},
  password?: string,
) {
  const state = loadProviders(empty)
  if (method === 'GET' && path === '/api/admin/providers') return ok(providerList(data, state))
  const match = /^\/api\/admin\/providers\/([^/]+)(?:\/([^/]+))?$/.exec(path)
  const id = providerIds.find((id) => id === match?.[1])
  const action = match?.[2]
  const missing = () => fail(404, 'NOT_FOUND', 'API not found')
  if (!id) return missing()
  const saved = state[id]
  const detail = providerDetail(data, id, saved)
  if (method === 'GET' && !action) return ok(detail)
  if (method === 'PUT' && action === 'config') {
    if (scenarioFlag() === 'conflict') {
      clearScenario()
      const other = structuredClone(saved.config)
      other.limits.retries = (other.limits.retries + 1) % 6
      updateConfig(state, id, other)
      saveProviders(state, empty)
    }
    if (body.version !== saved.version) return fail(409, 'CONFIG_CHANGED', 'Configuration changed')
    const invalid = invalidFields(id, body.config)
    if (invalid.length)
      return fail(
        422,
        'VALIDATION_FAILED',
        'Invalid config',
        invalid.map((field) => ({ field, message: 'Invalid value' })),
      )
    updateConfig(state, id, body.config as ProviderConfig)
    saveProviders(state, empty)
    return ok(providerDetail(data, id, saved))
  }
  const finish = () => {
    saveProviders(state, empty)
    return ok(providerDetail(data, id, saved))
  }
  if (method === 'POST' && action === 'pause') {
    const until = body.until
    if (until !== null && (typeof until !== 'string' || !(Date.parse(until) > Date.now())))
      return fail(422, 'VALIDATION_FAILED', 'Invalid end time')
    if (!saved.paused) {
      saved.paused = true
      saved.pausedUntil = until
      logChange(state, id, { kind: 'PAUSE', until })
    }
    return finish()
  }
  if (method === 'POST' && action === 'resume') {
    if (saved.paused) {
      saved.paused = false
      saved.pausedUntil = null
      logChange(state, id, { kind: 'RESUME' })
    }
    return finish()
  }
  if (method === 'PUT' && action === 'key' && detail.keyRequired) {
    if (!password || body.password !== password)
      return fail(403, 'WRONG_PASSWORD', 'Incorrect password')
    if (!accepted(body.key)) return fail(422, 'KEY_REJECTED', 'Key rejected')
    const last4 = body.key.trim().slice(-4)
    const entry = logChange(state, id, { kind: 'KEY', keyLast4: last4 })
    saved.key = { source: 'STORED', last4, setAt: entry.at }
    if (id === 'gemini' && ['key-rejected', 'not-configured'].includes(scenarioFlag() ?? ''))
      clearScenario()
    return finish()
  }
  if (method !== 'POST' || action !== 'test') return missing()
  const candidate = Object.hasOwn(body, 'key')
  if (!candidate && (detail.status === 'PAUSED' || detail.status === 'NOT_CONFIGURED'))
    return ok({ ok: false, latencyMs: null, code: 'UNAVAILABLE' })
  const code = candidate
    ? accepted(body.key) && detail.keyRequired
      ? null
      : 'KEY_REJECTED'
    : (detail.problem?.code ?? null)
  const checks = saved.checks
  checks.calls++
  if (code) {
    checks.failed++
    if (!candidate) checks.lastFailureAt = new Date().toISOString()
  } else if (!candidate) checks.lastSuccessAt = new Date().toISOString()
  saveProviders(state, empty)
  return ok({ ok: !code, latencyMs: code ? null : 380, code } satisfies ConnectionResult)
}
