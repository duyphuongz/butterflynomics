/**
 * Backend giả của thông báo (spec 017 mục 3, 019 mục 5).
 *
 * Sự kiện suy ra từ dữ liệu của các mock khác mỗi lần hỏi, không nơi nào phải gọi tới đây.
 * Kho `bfn.mock.notifications` giữ hộp thư của từng tài khoản: thông báo đã tới, theo thứ tự
 * tới (mới nhất trước), kèm đã đọc hay chưa. Nhờ thứ tự này `after` không sót và không lặp.
 * Thử lỗi: `bfn.mock.fail` = `notifications` (tải) hoặc `notifications-save` (lưu).
 */
import type { Me } from '@/types/auth.types'
import type {
  Notification,
  NotificationKind,
  NotificationPage,
  NotificationSettings,
} from '@/types/notification.types'
import type { AnalysisSummary } from '@/types/workspace.types'
import { limitOf, reached, rungAmount } from '@/features/admin/budget/config'
import { adminScenario } from './adminMock'
import { currentBudget } from './admin/budgetStore'
import { adminData } from './admin/data'
import { endedRuns } from './admin/live'
import { providerList } from './admin/providers'
import { loadProviders } from './admin/providerStore'
import { usdTotal } from './admin/metrics'
import { addDays, isoDate } from './billing/dates'
import { billingOfRecord, chargeOf } from './billing/ledger'
import { currentCycle } from './billing/subscription'
import { failing } from './mockFlags'
import { fail, ok, unauthorized, unavailable } from './responses'
import { readAccount } from './workspaceMock'

const KEY = 'bfn.mock.notifications'
const PAGE = 20
const KEEP = 200
const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE
/** Lần mở đầu chỉ lấy việc của 30 ngày qua, và coi việc cũ hơn một ngày là đã đọc. */
const FIRST_DAYS = 30
/** Trang Theo dõi trực tiếp của mock chạy bài liên tục cho dễ xem; thông báo thì lấy thưa hơn. */
const SAMPLE_GAP = 10 * MINUTE

type SettingKind = keyof NotificationSettings
type Fact = Omit<Notification, 'read'> & { sample?: boolean }
type Inbox = {
  /** Việc xảy ra trước lúc này thì không vào hộp thư. */
  since: number
  items: Notification[]
  settings: NotificationSettings
  /** Lỗi API đang diễn ra và đã báo. Hết lỗi thì bỏ ra, để lần lỗi sau được báo lại. */
  openErrors: string[]
}

const userKinds: SettingKind[] = ['REPORT_DONE', 'ANALYSIS_FAILED']
/** Quản trị viên chỉ nhận sự kiện của hệ thống (spec 020). */
const adminKinds: SettingKind[] = ['ANALYSIS_FAILED', 'JOB', 'PROVIDER', 'COST']
const kindsFor = (user: Me) => (user.role === 'ADMIN' ? adminKinds : userKinds)

/* ── Kho ── */

const memory = new Map<string, string>()

function load(): Record<string, Inbox> {
  try {
    const raw = memory.get(KEY) ?? localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Record<string, Inbox>) : {}
  } catch {
    return {}
  }
}

function save(store: Record<string, Inbox>) {
  const json = JSON.stringify(store)
  try {
    localStorage.setItem(KEY, json)
    memory.delete(KEY)
  } catch {
    memory.set(KEY, json)
  }
}

/* ── Sự kiện ── */

function ownAnalyses(analyses: AnalysisSummary[]): Fact[] {
  return analyses.flatMap((analysis): Fact[] => {
    if (analysis.status === 'PROCESSING' || !analysis.completedAt) return []
    const done = analysis.status === 'COMPLETED'
    return [
      {
        id: `analysis:${analysis.id}`,
        kind: done ? 'REPORT_DONE' : 'ANALYSIS_FAILED',
        params: {
          title: analysis.title,
          ...(!done && { failure: analysis.failure ?? 'INTERNAL' }),
        },
        target: { page: 'ANALYSIS', id: analysis.id },
        at: analysis.completedAt,
      },
    ]
  })
}

/** Mọi bài bị lỗi, không có tiêu đề. Bài quản trị tự dừng thì không báo. */
function failedRuns(now: number, empty: boolean): Fact[] {
  return endedRuns(now, empty)
    .filter(({ status }) => status === 'FAILED')
    .map(({ id, origin, at }) => ({
      id: `run:${id}`,
      kind: 'ANALYSIS_FAILED',
      params: { runId: id, origin },
      target: { page: 'LIVE', id },
      at: new Date(at).toISOString(),
      sample: id.startsWith('live-'),
    }))
}

/** Job nền bị lỗi hoặc quá hạn. Bài phân tích lỗi đã có loại riêng. */
function jobFacts(): Fact[] {
  const { jobs, errors } = adminData(adminScenario())
  const target = { page: 'SYSTEM' } as const
  return [
    ...errors
      .filter(({ jobType }) => jobType !== 'ANALYZE')
      .map(({ id, jobType, at }): Fact => ({
        id: `job:${id}`,
        kind: 'JOB',
        params: { job: jobType, state: 'FAILED' },
        target,
        at,
      })),
    ...jobs.flatMap(({ type, overdue, lastSucceededAt }): Fact[] =>
      overdue && lastSucceededAt
        ? [
            {
              id: `job:${type}:overdue:${lastSucceededAt}`,
              kind: 'JOB',
              params: { job: type, state: 'OVERDUE' },
              target,
              // Các job theo lịch đều chạy hằng ngày.
              at: new Date(Date.parse(lastSucceededAt) + DAY).toISOString(),
            },
          ]
        : [],
    ),
  ]
}

function costs(noBudget: boolean): Fact[] {
  const data = adminData(adminScenario())
  const month = data.generatedAt.slice(0, 7)
  const config = currentBudget(noBudget, month)
  if (!config) return []
  const charges = data.charges
    .filter((charge) => charge.at.startsWith(month))
    .toSorted((a, b) => a.at.localeCompare(b.at))
  const spentUsd = usdTotal(charges)
  return config.rungs.flatMap(({ kind, percent, enabled }): Fact[] => {
    const amount = rungAmount(config, percent)
    if (!enabled || !reached(spentUsd, amount)) return []
    const index = charges.findIndex((_, i) => reached(usdTotal(charges.slice(0, i + 1)), amount))
    return [
      {
        id: `cost:${month}:${kind}:${percent}`,
        kind: 'COST',
        params: { percent, spentUsd, budgetUsd: limitOf(config) },
        target: { page: 'COST' },
        at: charges[index]?.at ?? data.generatedAt,
      },
    ]
  })
}

/** Mỗi lần API bắt đầu lỗi hoặc bị tạm dừng là một thông báo, dù sau đó lỗi lặp lại bao nhiêu lần. */
function providerFacts(inbox: Inbox): Fact[] {
  const scenario = adminScenario()
  const state = loadProviders(scenario === 'empty')
  const { providers } = providerList(adminData(scenario), state)
  const open: string[] = []
  const facts = providers.flatMap(({ id, status, problem }): Fact[] => {
    const target = { page: 'PROVIDER', id } as const
    if (status === 'PAUSED') {
      const at = state[id].history.find((entry) => entry.kind === 'PAUSE')?.at
      return at
        ? [
            {
              id: `provider:${id}:PAUSED:${at}`,
              kind: 'PROVIDER',
              params: { provider: id, state: 'PAUSED' },
              target,
              at,
            },
          ]
        : []
    }
    if (status !== 'ERROR' || !problem) return []
    const key = `${id}:${problem.code}`
    open.push(key)
    if (inbox.openErrors.includes(key)) return []
    return [
      {
        id: `provider:${key}:${problem.at}`,
        kind: 'PROVIDER',
        params: { provider: id, state: 'ERROR' },
        target,
        at: problem.at,
      },
    ]
  })
  // Đang tạm dừng thì chưa biết lỗi đã hết hay chưa, nên giữ nguyên.
  const paused = providers.filter((p) => p.status === 'PAUSED').map((p) => p.id + ':')
  inbox.openErrors = [
    ...open,
    ...inbox.openErrors.filter(
      (key) => !open.includes(key) && paused.some((prefix) => key.startsWith(prefix)),
    ),
  ]
  return facts
}

function billingFacts(
  { billing: record, rows, quota }: ReturnType<typeof readAccount>,
  now: number,
): Fact[] {
  const { sub, settings } = record
  const facts: Fact[] = []
  const add = (id: string, at: string, event: string, params: Notification['params']) =>
    facts.push({
      id: 'billing:' + id,
      kind: 'BILLING',
      params: { event, ...params },
      target: { page: 'BILLING' },
      at,
    })

  const cycle = currentCycle(sub)
  const usage = quota.cycle ?? { limit: Infinity, used: 0 }
  const today = isoDate(now)
  /** Lúc gửi bài làm số lượt đã dùng chạm `count`. */
  const crossedAt = (from: string, count: number) => {
    let used = 0
    for (const row of rows) {
      if (row.at < from) continue
      used += chargeOf(row)
      if (used >= count) return row.at
    }
    return new Date(now).toISOString()
  }
  const near = Math.ceil(usage.limit * 0.8)
  const out = usage.used >= usage.limit
  if (settings.notifyNear && !out && usage.used >= near)
    add(`near:${cycle.startAt}:${usage.limit}`, crossedAt(cycle.startAt, near), 'NEAR', {
      used: usage.used,
      limit: usage.limit,
    })
  if (settings.notifyOut && out)
    add(`out:${cycle.startAt}:${usage.limit}`, crossedAt(cycle.startAt, usage.limit), 'OUT', {
      used: usage.used,
      limit: usage.limit,
    })
  else if (settings.notifyOut && quota.used >= quota.limit)
    add(`out:${today}:${quota.limit}`, crossedAt(today, quota.limit), 'OUT', {
      used: quota.used,
      limit: quota.limit,
    })

  const { next } = billingOfRecord(record, rows, now)
  if (settings.notifyBefore && next?.amountVnd && !sub.pastDue && addDays(next.at, -3) <= today)
    add(`before:${next.at}`, addDays(next.at, -3) + 'T00:00:00.000Z', 'BEFORE', {
      amountVnd: next.amountVnd,
      date: next.at,
    })

  for (const invoice of sub.invoices) {
    invoice.events.forEach(({ kind, at }, index) => {
      if (kind === 'CREATED') return
      const event = kind === 'DECLINED' ? 'PAST_DUE' : kind
      add(`${invoice.id}:${index}`, at, event, {
        amountVnd: kind === 'REFUNDED' ? invoice.refundedVnd : invoice.totalVnd,
      })
    })
  }
  return facts
}

/* ── Hộp thư ── */

function collect(user: Me, inbox: Inbox, first: boolean, now: number) {
  const facts: Fact[] = []
  if (user.role === 'ADMIN') {
    const scenario = adminScenario()
    // Hộp thư lưu từ bản trước còn bài và gói cước của chính quản trị viên.
    inbox.items = inbox.items.filter(
      ({ target }) => target?.page !== 'ANALYSIS' && target?.page !== 'BILLING',
    )
    facts.push(
      ...failedRuns(now, scenario === 'empty'),
      ...jobFacts(),
      ...providerFacts(inbox),
      ...costs(scenario === 'no-budget'),
    )
  } else {
    const account = readAccount(user, now)
    facts.push(...ownAnalyses(account.analyses), ...billingFacts(account, now))
  }
  const known = new Set(inbox.items.map((item) => item.id))
  let latestSample = -Infinity
  for (const { id, at } of inbox.items)
    if (id.startsWith('run:live-')) latestSample = Math.max(latestSample, Date.parse(at))

  for (const { sample, ...fact } of facts.sort((a, b) => a.at.localeCompare(b.at))) {
    if (known.has(fact.id)) continue
    // Dữ liệu minh họa có thể ghi giờ sau đồng hồ máy.
    const time = Math.min(Date.parse(fact.at), now)
    if (time < inbox.since) continue
    if (sample) {
      if (time - latestSample < SAMPLE_GAP) continue
      latestSample = time
    }
    inbox.items.unshift({
      ...fact,
      at: new Date(time).toISOString(),
      read: first && time < now - DAY,
    })
  }
  inbox.items = inbox.items.slice(0, KEEP)
}

/** Trang 20 thông báo mới nhất, hoặc mọi thông báo tới sau `after`. `unread` đếm trên cả hộp thư. */
export function notificationPage(
  items: Notification[],
  kinds: NotificationKind[],
  settings: NotificationSettings,
  after?: string | null,
): NotificationPage {
  const visible = (list: Notification[]) =>
    list.filter(
      ({ kind }) => kind === 'BILLING' || (kinds.includes(kind) && settings[kind] !== false),
    )
  const cursor = after ? items.findIndex((item) => item.id === after) : -1
  return {
    items: cursor < 0 ? visible(items).slice(0, PAGE) : visible(items.slice(0, cursor)),
    unread: visible(items).filter((item) => !item.read).length,
  }
}

export const NOTIFICATION_PATHS = [
  '/api/me/notifications',
  '/api/me/notifications/read',
  '/api/me/notification-settings',
]

export function handleNotificationRequest(
  method: string,
  url: URL,
  body: Record<string, unknown>,
  user: Me | null,
  now = Date.now(),
): Response | null {
  const path = url.pathname
  if (!NOTIFICATION_PATHS.includes(path)) return null
  if (!user) return unauthorized()
  if (failing(method === 'GET' ? 'notifications' : 'notifications-save')) return unavailable()

  const store = load()
  const first = !store[user.email]
  const inbox = (store[user.email] ??= {
    since: now - FIRST_DAYS * DAY,
    items: [],
    settings: {},
    openErrors: [],
  })
  const kinds = kindsFor(user)
  const visibleSettings = () =>
    Object.fromEntries(kinds.map((kind) => [kind, inbox.settings[kind] ?? true]))
  const invalid = (field: string, message: string) =>
    fail(400, 'VALIDATION_FAILED', 'Invalid data', [{ field, message }])

  if (path === '/api/me/notifications' && method === 'GET') {
    collect(user, inbox, first, now)
    save(store)
    return ok(notificationPage(inbox.items, kinds, inbox.settings, url.searchParams.get('after')))
  }

  if (path === '/api/me/notifications/read' && method === 'POST') {
    const { ids } = body
    if (ids !== 'ALL' && !(Array.isArray(ids) && ids.every((id) => typeof id === 'string')))
      return invalid('ids', 'must be a list of ids or ALL')
    for (const item of inbox.items) if (ids === 'ALL' || ids.includes(item.id)) item.read = true
    save(store)
    return ok(null)
  }

  if (path === '/api/me/notification-settings') {
    if (method === 'GET') return ok(visibleSettings())
    if (method === 'PUT') {
      const wrong = kinds.find((kind) => typeof body[kind] !== 'boolean')
      if (wrong) return invalid(wrong, 'must be a boolean')
      // Loại chỉ dành cho quản trị mà người thường gửi lên thì bỏ qua.
      for (const kind of kinds) inbox.settings[kind] = body[kind] as boolean
      save(store)
      return ok(visibleSettings())
    }
  }
  return fail(404, 'NOT_FOUND', `No mock handler for ${method} ${path}`)
}
