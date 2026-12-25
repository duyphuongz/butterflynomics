import type { ConfigChange } from '@/types/provider.types'
import type { AnalysisDetail, AnalysisStep } from '@/types/analysis.types'
import type {
  ClusterArticle,
  AnalysisSummary,
  EventFamily,
  HotNews,
  LedgerResult,
  Milestone,
} from '@/types/workspace.types'
import { quotaState } from '@/features/billing/quota'
import { adminScenario } from './adminMock'
import { heldStart } from '@/mocks/admin/liveStore'
import { loadProviders } from '@/mocks/admin/providerStore'
import { budgetStop } from '@/mocks/admin/budget'
import { gatewayResponse } from './billing/gateway'
import { BILLING_PATHS, billingResponse, plansResponse } from './billing/handlers'
import { limitPlanId } from './billing/subscription'
import {
  ledgerRows,
  openRecord,
  quotaOfRecord,
  reusedRow,
  type BillingRecord,
} from './billing/ledger'
import { billingScene, failing } from './mockFlags'
import { mockReport, mockScore, SCORE_WINDOW } from './analysisReports'
import { DEMO_ACCOUNT } from './demoAccount'
import { ledgerDetail } from './ledgerMock'
import { fail, json, ok, unauthorized, unavailable } from './responses'

/**
 * Backend giả cho trang Tổng quan và trang đọc bản phân tích. Chạy trong `pnpm dev:mock`.
 *
 * - Tài khoản demo có sẵn dữ liệu đủ mọi trạng thái. Tài khoản đăng ký mới không có
 *   phân tích nào, dùng để xem trạng thái "người dùng mới".
 * - Phân tích mới ở trạng thái PROCESSING trong MOCK_PROCESSING_MS rồi chuyển COMPLETED.
 *   Trong lúc đó GET /api/analyses/{id} đi qua lần lượt 5 bước xử lý.
 *   Link hoặc văn bản có chữ "fail" thì chuyển FAILED; "fail-internal" thì ra lỗi INTERNAL.
 * - Thử lỗi từng khối (kể cả admin): đặt localStorage `bfn.mock.fail` = danh sách cách nhau bởi dấu phẩy,
 *   gồm quota, analyses, submit, news, articles, summary, ledger, milestones, report,
 *   billing, billing-settings, usage. Endpoint tương ứng trả 503.
 * - Lượt tính theo sổ ở mocks/billing. Tình huống gói: localStorage `bfn.mock.billing` =
 *   paid (mặc định của demo), free, out, late, ending, pending, fresh (mặc định của tài khoản mới).
 *   Ví dụ trong console: localStorage.setItem('bfn.mock.fail', 'news,ledger')
 * - Đổi gói và trả tiền: cờ lỗi billing-pay; trang cổng giả lập gọi /api/mock-gateway/:id.
 * - Ngân sách quản trị: chạm trần ngày thì không ai gửi được, chạm "Ngừng nhận bài mới" thì chặn
 *   người đang dùng hạn mức Miễn phí (503 SERVICE_PAUSED).
 */

// Đổi hậu tố khi dữ liệu mẫu đổi, để trình duyệt không dùng lại bản cũ đã lưu.
const STORE_KEY = 'bfn.mock.workspace.2'
export const MOCK_PROCESSING_MS = 8000
export const MIN_TEXT_LENGTH = 200
export const MAX_TEXT_LENGTH = 20_000

type StoredAnalysis = AnalysisSummary & {
  /** Thời điểm (ms) phân tích giả chạy xong. Chỉ có ở phân tích tạo trong mock. */
  readyAt?: number
}
type UserData = { analyses: StoredAnalysis[]; milestones: Milestone[]; billing?: BillingRecord }
/** Dữ liệu đã qua `userData`: sổ lượt luôn có. */
type OpenData = UserData & { billing: BillingRecord }
type Store = Record<string, UserData>
type MockUser = { userId: string; email: string }

const HOUR = 3_600_000
const DAY = 24 * HOUR

/* ── Lưu trữ ── */

function loadStore(): Store {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    return raw ? (JSON.parse(raw) as Store) : {}
  } catch {
    return {}
  }
}

function saveStore(store: Store) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store))
  } catch {
    /* storage lỗi: dữ liệu mock chỉ sống trong phiên này */
  }
}

const iso = (ms: number) => new Date(ms).toISOString()
const isoDate = (ms: number) => iso(ms).slice(0, 10)
const startOfUtcDay = (ms: number) => Math.floor(ms / DAY) * DAY

/* ── Dữ liệu mẫu của tài khoản demo ── */

function demoData(now: number): UserData {
  const analyses: StoredAnalysis[] = [
    {
      id: 'a-demo-1',
      title:
        'Notice of modification: additional tariffs on electronic components imported from China',
      source: {
        type: 'URL',
        url: 'https://example.com/federal-register/electronic-components-tariff',
        publisher: 'Federal Register',
      },
      family: 'TRADE',
      status: 'COMPLETED',
      createdAt: iso(now - 2 * HOUR),
      completedAt: iso(now - 2 * HOUR + 50_000),
      failure: null,
      scoring: { state: 'PENDING', expectedAt: null },
    },
    {
      id: 'a-demo-2',
      title: 'https://example.com/news/markets/tariff-talks-live',
      source: {
        type: 'URL',
        url: 'https://example.com/news/markets/tariff-talks-live',
        publisher: null,
      },
      family: null,
      status: 'FAILED',
      createdAt: iso(now - 5 * HOUR),
      completedAt: iso(now - 5 * HOUR + 12_000),
      failure: 'FETCH_FAILED',
      scoring: null,
    },
    {
      id: 'a-demo-3',
      title: 'Federal Reserve holds the policy rate and signals a slower path of cuts',
      source: {
        type: 'URL',
        url: 'https://example.com/fed/policy-statement',
        publisher: 'Federal Reserve',
      },
      family: 'INTEREST_RATE',
      status: 'COMPLETED',
      createdAt: iso(now - 3 * DAY),
      completedAt: iso(now - 3 * DAY + 41_000),
      failure: null,
      scoring: { state: 'PENDING', expectedAt: null },
    },
    {
      id: 'a-demo-4',
      title: 'Commerce tightens export controls on advanced AI chips to additional destinations',
      source: {
        type: 'URL',
        url: 'https://example.com/bis/advanced-chips-rule',
        publisher: 'Bureau of Industry and Security',
      },
      family: 'EXPORT_CONTROL',
      status: 'COMPLETED',
      createdAt: iso(now - 9 * DAY),
      completedAt: iso(now - 9 * DAY + 63_000),
      failure: null,
      scoring: {
        state: 'SCORED',
        scoredAt: iso(now - 1 * DAY),
        directionalHits: 6,
        evaluatedCount: 10,
      },
    },
    {
      id: 'a-demo-5',
      title: 'Steel and aluminum tariff exemptions narrowed for three trading partners',
      source: { type: 'TEXT' },
      family: 'TRADE',
      status: 'COMPLETED',
      createdAt: iso(now - 12 * DAY),
      completedAt: iso(now - 12 * DAY + 38_000),
      failure: null,
      scoring: {
        state: 'SCORED',
        scoredAt: iso(now - 4 * DAY),
        directionalHits: 7,
        evaluatedCount: 10,
      },
    },
    {
      id: 'a-demo-6',
      title: 'Treasury announces new reporting rules for outbound investment',
      source: {
        type: 'URL',
        url: 'https://example.com/treasury/outbound-investment',
        publisher: 'U.S. Treasury',
      },
      family: 'OTHER',
      status: 'COMPLETED',
      createdAt: iso(now - 20 * DAY),
      completedAt: iso(now - 20 * DAY + 35_000),
      failure: null,
      // Họ OTHER không có mô hình xếp hạng nên không vào sổ dự đoán.
      scoring: null,
    },
  ]
  const milestones: Milestone[] = [
    {
      id: 'm-demo-past',
      analysisId: 'a-demo-5',
      analysisTitle: analyses[4].title,
      kind: 'EFFECTIVE',
      date: isoDate(now - 2 * DAY),
      description: 'Mức thuế mới bắt đầu có hiệu lực.',
    },
    {
      id: 'm-demo-1',
      analysisId: 'a-demo-1',
      analysisTitle: analyses[0].title,
      kind: 'EFFECTIVE',
      date: isoDate(now + 3 * DAY),
      description: 'Mức thuế áp dụng cho hàng tới cảng từ ngày này.',
    },
    {
      id: 'm-demo-2',
      analysisId: 'a-demo-5',
      analysisTitle: analyses[4].title,
      kind: 'DEADLINE',
      date: isoDate(now + 10 * DAY),
      description: 'Hạn góp ý về danh mục miễn trừ.',
    },
    {
      id: 'm-demo-3',
      analysisId: 'a-demo-4',
      analysisTitle: analyses[3].title,
      kind: 'EFFECTIVE',
      date: isoDate(now + 24 * DAY),
      description: 'Quy định áp dụng cho đơn hàng ký sau ngày này.',
    },
  ]
  return { analyses, milestones }
}

/** Tin nóng là dữ liệu chung, giống nhau với mọi người dùng. */
export function mockHotNews(now: number): HotNews {
  return {
    updatedAt: iso(now - 10 * 60_000),
    items: [
      {
        id: 'h-1',
        title: 'US and EU announce talks on reciprocal tariff adjustments',
        family: 'TRADE',
        heat: 'VERY_HOT',
        articleCount: 46,
        sourceCount: 18,
        firstSeenAt: iso(now - 6 * HOUR),
        representativeUrl: 'https://example.com/news/us-eu-reciprocal-tariff-talks',
        imageUrl: null,
        analysisId: 'sys-h-1',
      },
      {
        id: 'h-2',
        title: 'New restrictions proposed on semiconductor equipment exports',
        family: 'EXPORT_CONTROL',
        heat: 'HOT',
        articleCount: 23,
        sourceCount: 11,
        firstSeenAt: iso(now - 3 * HOUR),
        representativeUrl: 'https://example.com/news/semiconductor-equipment-export-rule',
        imageUrl: null,
        analysisId: null,
      },
      {
        id: 'h-3',
        title: 'Fed officials signal debate over timing of the next rate cut',
        family: 'INTEREST_RATE',
        heat: 'RISING',
        articleCount: 9,
        sourceCount: 6,
        firstSeenAt: iso(now - 14 * HOUR),
        representativeUrl: 'https://example.com/news/fed-officials-rate-cut-timing',
        imageUrl: null,
        analysisId: null,
      },
      {
        id: 'h-4',
        title: 'Agriculture department outlines support for exporters hit by retaliation',
        family: 'OTHER',
        heat: 'RISING',
        articleCount: 7,
        sourceCount: 5,
        firstSeenAt: iso(now - 20 * HOUR),
        representativeUrl: 'https://example.com/news/agriculture-exporter-support',
        // Backend giả không gọi ra ngoài: dùng ảnh chủ đề.
        imageUrl: null,
        analysisId: null,
      },
    ],
  }
}

/* ── Bài trong cụm tin nóng ── */

/** Tòa soạn hư cấu: không gán bài giả cho tòa soạn thật. */
const MOCK_PUBLISHERS = [
  'Policy Wire',
  'Trade Desk Daily',
  'Harbor Ledger',
  'Capital Brief',
  'Market Lens',
  'Federal Notes',
  'Supply Chain Review',
  'Tariff Watch',
  'Rate Monitor',
  'Chip Policy Journal',
  'Atlantic Trade Report',
  'Midwest Business Post',
  'Economic Bulletin',
  'Commerce Daily',
  'Port Logistics News',
  'Washington Policy Desk',
  'Industry Signal',
  'Export Review',
]

const MOCK_HEADLINES: Record<string, string[]> = {
  'h-1': [
    'US and EU open talks on reciprocal tariff adjustments',
    'Which products could come up first in US–EU tariff talks',
    'Ports prepare for possible changes in import duties',
    'Importers recalculate costs for shipments already at sea',
    'How reciprocal tariffs are calculated',
    'Carmakers watch the transatlantic trade agenda',
  ],
  'h-2': [
    'New restrictions proposed on semiconductor equipment exports',
    'What the proposed rule covers and what it leaves out',
    'Chip equipment makers assess exposure to the new controls',
    'Allies weigh whether to align with US export rules',
    'Comment period opens on semiconductor equipment controls',
    'How export licensing works for advanced tools',
  ],
  'h-3': [
    'Fed officials signal debate over timing of the next rate cut',
    'Minutes show divided views on the pace of easing',
    'Rate-sensitive sectors react to shifting expectations',
    'What a slower path of cuts means for borrowers',
    'Bond markets reprice after Fed remarks',
    'Housing and utilities watch the rate outlook',
  ],
  'h-4': [
    'Agriculture department outlines support for exporters hit by retaliation',
    'Farm exporters review eligibility for new support',
    'Retaliatory tariffs and their effect on crop exports',
    'Grain shippers look for alternative markets',
    'How past support programs were paid out',
    'Lawmakers question the size of the package',
  ],
}

const HEADLINE_PREFIXES = [
  '',
  'Analysis: ',
  'Explainer: ',
  'Update: ',
  'Q&A: ',
  'What to know: ',
  'Live: ',
  'Briefing: ',
]

/** Danh sách bài của một cụm: đúng articleCount bài, từ đúng sourceCount tòa soạn. */
export function mockClusterArticles(clusterId: string, now: number): ClusterArticle[] | null {
  const news = mockHotNews(now)
  const cluster = news.items.find((c) => c.id === clusterId)
  if (!cluster) return null
  const heads = MOCK_HEADLINES[clusterId] ?? [cluster.title]
  const first = Date.parse(cluster.firstSeenAt)
  const last = Date.parse(news.updatedAt)
  return Array.from({ length: cluster.articleCount }, (_, i) => {
    const publisher = MOCK_PUBLISHERS[i % cluster.sourceCount]
    const prefix = HEADLINE_PREFIXES[Math.floor(i / heads.length) % HEADLINE_PREFIXES.length]
    const slug = publisher.toLowerCase().replace(/[^a-z]+/g, '-')
    return {
      id: `${clusterId}-art-${i + 1}`,
      title: prefix + heads[i % heads.length],
      publisher,
      url: `https://example.com/${slug}/${clusterId}-${i + 1}`,
      // Bài mới nhất trước, rải đều từ lúc cụm xuất hiện tới lần cập nhật gần nhất.
      publishedAt: iso(last - ((last - first) * i) / Math.max(1, cluster.articleCount - 1)),
      imageUrl: null,
    }
  })
}

/* ── Đọc dữ liệu của một người dùng ── */

/** Lấy dữ liệu người dùng, tạo dữ liệu demo lần đầu, chốt các phân tích giả đã chạy xong. */
function userData(store: Store, user: MockUser, now: number): OpenData {
  const demo = user.email === DEMO_ACCOUNT.email
  let data = store[user.email]
  if (!data) {
    data = demo ? demoData(now) : { analyses: [], milestones: [] }
    store[user.email] = data
  }
  if (data.analyses.some((a) => a.readyAt)) {
    const history = providers().gemini.history.toReversed()
    data.analyses = data.analyses.map((a) => settle(a, now, history))
  }
  data.billing = openRecord(data.billing, billingScene(), demo, data.analyses, now, user.email)
  return data as OpenData
}

/** Đánh dấu bài bị quản trị viên dừng để hoàn lượt, cả ngày lẫn kỳ. Phiên 12 gọi khi dừng bài. */
export function refundStoppedAnalysis(email: string, analysisId: string, now = Date.now()) {
  const store = loadStore()
  const billing = store[email]?.billing
  if (!billing) return
  billing.stopped[analysisId] ??= iso(now)
  saveStore(store)
}

/** Tiến độ của một bài lúc `now`: tính lại giờ xong, chốt kết quả nếu đã tới. */
function settle(a: StoredAnalysis, now: number, history: ConfigChange[]): StoredAnalysis {
  if (!a.readyAt) return a
  const start = heldStart(Date.parse(a.createdAt), QUEUED_MS, now)
  const readyAt = completionTime(start, now, history)
  return readyAt <= now ? finish({ ...a, readyAt }) : { ...a, readyAt }
}

/* ── Bài của tài khoản demo ở trang Theo dõi trực tiếp (spec 017) ── */

export type DemoRun = Pick<AnalysisSummary, 'id' | 'family' | 'status' | 'failure'> & {
  /** Bước đang chạy; null khi còn chờ hoặc đã kết thúc. */
  step: AnalysisStep | null
  /** Lúc xếp hàng, lúc bắt đầu chạy và lúc kết thúc (ms). */
  queuedAt: number
  startedAt: number
  endedAt: number | null
}

/** Chỉ đọc, không ghi kho. Chỉ bài gửi trong mock, không lấy bài mẫu có sẵn. */
export function demoRuns(now: number): DemoRun[] {
  const data = loadStore()[DEMO_ACCOUNT.email]
  if (!data) return []
  const history = providers().gemini.history.toReversed()
  return data.analyses
    .filter((a) => !a.id.startsWith('a-demo-'))
    .map((stored) => {
      const { id, family, status, failure, createdAt, completedAt, readyAt } = settle(
        stored,
        now,
        history,
      )
      const queuedAt = Date.parse(createdAt)
      return {
        id,
        family,
        status,
        failure,
        step: status === 'PROCESSING' ? stepAt(readyAt ?? now, now) : null,
        queuedAt,
        startedAt: heldStart(queuedAt, QUEUED_MS, now) + QUEUED_MS,
        endedAt: completedAt ? Date.parse(completedAt) : null,
      }
    })
}

/** Quản trị dừng bài đang chạy hoặc bỏ bài đang chờ: ghi lỗi STOPPED rồi hoàn lượt. */
export function stopDemoAnalysis(id: string, now: number): 'STOPPED' | 'FINISHED' | 'MISSING' {
  const store = loadStore()
  const data = store[DEMO_ACCOUNT.email]
  const index = data?.analyses.findIndex((a) => a.id === id) ?? -1
  if (!data || index < 0) return 'MISSING'
  const item = settle(data.analyses[index], now, providers().gemini.history.toReversed())
  const running = item.status === 'PROCESSING'
  data.analyses[index] = running
    ? { ...item, status: 'FAILED', completedAt: iso(now), failure: 'STOPPED', scoring: null }
    : item
  delete data.analyses[index].readyAt
  // Ghi trước rồi mới hoàn lượt: hàm hoàn lượt tự đọc và ghi kho.
  saveStore(store)
  if (!running) return 'FINISHED'
  refundStoppedAnalysis(DEMO_ACCOUNT.email, id, now)
  return 'STOPPED'
}

const hotUrls = (now: number) => new Set(mockHotNews(now).items.map((c) => c.representativeUrl))

const rowsOf = (data: OpenData, now: number) =>
  ledgerRows(data.billing, data.analyses, hotUrls(now))

const quotaOf = (data: OpenData, now: number) => quotaOfRecord(data.billing, rowsOf(data, now), now)

/** Phân tích và gói của một tài khoản, để mocks/notifications.ts suy ra thông báo. */
export function readAccount(user: MockUser, now: number) {
  const store = loadStore()
  const data = userData(store, user, now)
  saveStore(store)
  return {
    analyses: data.analyses.map(publicView),
    billing: data.billing,
    rows: rowsOf(data, now),
    quota: quotaOf(data, now),
  }
}

function guessFamily(content: string): EventFamily {
  const text = content.toLowerCase()
  if (/tariff|thuế|trade/.test(text)) return 'TRADE'
  if (/export|chip|semiconductor|xuất khẩu|sanction|trừng phạt/.test(text)) return 'EXPORT_CONTROL'
  if (/rate|fed|lãi suất/.test(text)) return 'INTEREST_RATE'
  return 'OTHER'
}

/** Tiêu đề giả từ đường dẫn: /news/us-tariffs-on-chips → "Us tariffs on chips". */
function titleFromUrl(url: string): string {
  const slug = new URL(url).pathname.split('/').filter(Boolean).pop() ?? url
  const words = slug.replace(/[-_]+/g, ' ').trim()
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : url
}

function finish(a: StoredAnalysis): StoredAnalysis {
  const raw = a.source.type === 'URL' ? a.source.url : a.title
  const { readyAt, ...rest } = a
  const doneAt = iso(readyAt ?? Date.now())
  if (/fail/i.test(raw)) {
    return {
      ...rest,
      status: 'FAILED',
      completedAt: doneAt,
      failure: /fail-internal/i.test(raw)
        ? 'INTERNAL'
        : a.source.type === 'URL'
          ? 'FETCH_FAILED'
          : 'NOT_POLICY_NEWS',
      scoring: null,
    }
  }
  const family = guessFamily(raw)
  return {
    ...rest,
    title: a.source.type === 'URL' ? titleFromUrl(a.source.url) : a.title,
    family,
    status: 'COMPLETED',
    completedAt: doneAt,
    scoring: family === 'OTHER' ? null : { state: 'PENDING', expectedAt: null },
  }
}

const publicView = (a: StoredAnalysis): AnalysisSummary => {
  const view: StoredAnalysis = { ...a }
  delete view.readyAt
  return view
}

function limitParam(params: URLSearchParams, fallback: number): number {
  const n = Number(params.get('limit'))
  return Number.isInteger(n) && n > 0 ? Math.min(n, 50) : fallback
}

/* ── Chi tiết một phân tích ── */

const STEPS: AnalysisStep[] = ['READ', 'EXTRACT', 'PROPAGATE', 'WRITE', 'VERIFY']
/** Phần đầu của thời gian xử lý giả là lúc chờ tới lượt (step = null). */
const QUEUED_MS = 800
/** Thời gian chạy thật của một bài, không tính lúc chờ. */
export const DEMO_RUN_MS = MOCK_PROCESSING_MS - QUEUED_MS

// Tính lại từ lúc nhận bài để cả tab đóng trong lúc dừng cũng có cùng tiến độ.
function completionTime(start: number, now: number, history: ConfigChange[]) {
  const stepMs = (MOCK_PROCESSING_MS - QUEUED_MS) / STEPS.length
  let ready = start + MOCK_PROCESSING_MS
  let hold: number | undefined
  for (const h of history) {
    const at = Date.parse(h.at)
    if (at < start || at > now) continue
    if (h.kind === 'PAUSE' && at < ready) {
      const first = ready - MOCK_PROCESSING_MS + QUEUED_MS
      const boundary = first + Math.max(0, Math.ceil((at - first) / stepMs)) * stepMs
      if (boundary < ready) hold = boundary
    } else if (hold !== undefined && (h.kind === 'RESUME' || h.kind === 'AUTO_RESUME')) {
      ready += Math.max(0, at - hold)
      hold = undefined
    }
  }
  return ready + (hold === undefined ? 0 : Math.max(0, now - hold))
}

function stepAt(readyAt: number, now: number): AnalysisStep | null {
  const elapsed = now - (readyAt - MOCK_PROCESSING_MS) - QUEUED_MS
  if (elapsed < 0) return null
  const index = Math.floor((elapsed / (MOCK_PROCESSING_MS - QUEUED_MS)) * STEPS.length)
  return STEPS[Math.min(index, STEPS.length - 1)]
}

/** Phân tích hệ thống tự tạo từ tin nóng. Giờ khóa tính theo ngày UTC để không đổi giữa các lần tải. */
function systemAnalysis(id: string, now: number): StoredAnalysis | null {
  const cluster = mockHotNews(now).items.find((c) => c.analysisId === id)
  if (!cluster) return null
  const createdAt = startOfUtcDay(now) - 2 * HOUR
  return {
    id,
    title: cluster.title,
    source: { type: 'URL', url: cluster.representativeUrl, publisher: null },
    family: cluster.family,
    status: 'COMPLETED',
    createdAt: iso(createdAt),
    completedAt: iso(createdAt + 45_000),
    failure: null,
    scoring: cluster.family === 'OTHER' ? null : { state: 'PENDING', expectedAt: null },
  }
}

function detailOf(
  stored: StoredAnalysis,
  origin: AnalysisDetail['origin'],
  milestones: Milestone[],
  now: number,
): AnalysisDetail {
  const { status, failure, completedAt, ...rest } = publicView(stored)
  const base = { ...rest, origin }
  if (status === 'PROCESSING') {
    return { ...base, status, step: stepAt(stored.readyAt ?? now, now) }
  }
  const doneAt = completedAt ?? stored.createdAt
  if (status === 'FAILED') {
    return { ...base, status, completedAt: doneAt, failure: failure ?? 'INTERNAL' }
  }
  const report = mockReport(stored, milestones)
  const { scoring } = stored
  const baseline = DEMO_BASELINE_HITS[stored.id]
  const score =
    scoring?.state === 'SCORED'
      ? mockScore(
          report,
          scoring,
          baseline === undefined ? null : { hits: baseline, evaluated: scoring.evaluatedCount },
        )
      : null
  return { ...base, status, completedAt: doneAt, report, score }
}

/** Số công ty "cách đơn giản" đoán đúng ở hai bài demo đã chấm; a-demo-5 hơn hệ thống. */
const DEMO_BASELINE_HITS: Record<string, number> = { 'a-demo-4': 5, 'a-demo-5': 8 }

/* ── Tạo phân tích mới ── */

function parseHttpUrl(value: string | undefined): URL | null {
  try {
    const url = new URL(value ?? '')
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null
  } catch {
    return null
  }
}

const providers = () => loadProviders(adminScenario() === 'empty')

function createAnalysis(data: OpenData, body: Record<string, string>, now: number): Response {
  const { gemini, tinyfish } = providers()
  if (gemini.paused) return fail(503, 'SERVICE_PAUSED', 'Submissions paused')
  if (tinyfish.paused && body.type === 'URL')
    return fail(503, 'SERVICE_PAUSED', 'Links paused', [{ field: 'url', message: 'Links paused' }])
  const base = {
    id: `a-${crypto.randomUUID()}`,
    family: null,
    status: 'PROCESSING' as const,
    createdAt: iso(now),
    completedAt: null,
    failure: null,
    scoring: null,
    readyAt: now + MOCK_PROCESSING_MS,
  }
  let analysis: StoredAnalysis
  if (body.type === 'URL') {
    const url = parseHttpUrl(body.url)
    if (!url) {
      return fail(400, 'VALIDATION_FAILED', 'Invalid data', [
        { field: 'url', message: 'must be a valid http(s) URL' },
      ])
    }
    // Link đã có báo cáo của chính người dùng: trả bài cũ, không trừ, kể cả khi đã hết lượt.
    const done = data.analyses.find(
      (a) => a.status === 'COMPLETED' && a.source.type === 'URL' && a.source.url === url.href,
    )
    if (done) {
      data.billing.reused.push(reusedRow(done, now))
      return ok(publicView(done))
    }
    analysis = { ...base, title: url.href, source: { type: 'URL', url: url.href, publisher: null } }
  } else if (body.type === 'TEXT') {
    const text = (body.text ?? '').trim()
    if (text.length < MIN_TEXT_LENGTH || text.length > MAX_TEXT_LENGTH) {
      return fail(400, 'VALIDATION_FAILED', 'Invalid data', [
        {
          field: 'text',
          message: `length must be between ${MIN_TEXT_LENGTH} and ${MAX_TEXT_LENGTH}`,
        },
      ])
    }
    const firstLine = text.split('\n')[0].trim()
    const title = firstLine.length > 80 ? `${firstLine.slice(0, 80).trimEnd()}…` : firstLine
    analysis = { ...base, title, source: { type: 'TEXT' } }
  } else {
    return fail(400, 'VALIDATION_FAILED', 'Invalid data', [
      { field: 'type', message: 'must be URL or TEXT' },
    ])
  }
  // Ngân sách hệ thống: trần ngày chặn mọi người; mức ngừng của tháng không chặn người trả tiền.
  const stop = budgetStop(now)
  if (stop === 'DAILY_CAP' || (stop && limitPlanId(data.billing.sub) === 'FREE'))
    return json(503, {
      success: false,
      statusCode: 503,
      data: null,
      error: { code: 'SERVICE_PAUSED', message: 'Submissions paused' },
    })
  // Đọc và ghi sổ trong cùng một lượt chạy, nên hai bài gửi sát nhau không cùng lọt.
  const quota = quotaState(quotaOf(data, now))
  if (quota.left <= 0) {
    // Retry-After: số giây tới lúc dùng lại được (chuẩn HTTP cho 429).
    const retryAfter = Math.max(1, Math.ceil((Date.parse(quota.availableAt) - now) / 1000))
    return fail(429, 'QUOTA_EXCEEDED', 'Analysis quota exceeded', [], {
      'Retry-After': String(retryAfter),
    })
  }
  data.analyses.unshift(analysis)
  return ok(publicView(analysis), 202)
}

/* ── Định tuyến ── */

/**
 * Trả Response nếu request thuộc trang Tổng quan hoặc trang bản phân tích, null nếu không (để mockApi xử lý tiếp).
 * `user` là người dùng đã xác thực từ Bearer token, null nếu không có hoặc sai token.
 */
export function handleWorkspaceRequest(
  method: string,
  path: string,
  params: URLSearchParams,
  body: Record<string, string>,
  user: MockUser | null,
  now = Date.now(),
): Response | null {
  if (method === 'GET' && path === '/api/news/hot') {
    if (!user) return unauthorized()
    if (failing('news')) return unavailable()
    const { tinyfish } = providers()
    const pausedAt = tinyfish.paused && tinyfish.history.find((h) => h.kind === 'PAUSE')?.at
    const news = mockHotNews(pausedAt ? Date.parse(pausedAt) : now)
    return ok({ ...news, items: news.items.slice(0, limitParam(params, 3)) })
  }

  const articles = /^\/api\/news\/hot\/([^/]+)\/articles$/.exec(path)
  if (method === 'GET' && articles) {
    if (!user) return unauthorized()
    if (failing('articles')) return unavailable()
    const items = mockClusterArticles(decodeURIComponent(articles[1]), now)
    if (!items) return fail(404, 'NOT_FOUND', 'Cluster not found')
    return ok({ items: items.slice(0, limitParam(params, 50)) })
  }

  const summary = /^\/api\/news\/hot\/([^/]+)\/summary$/.exec(path)
  if (method === 'GET' && summary) {
    if (!user) return unauthorized()
    if (providers().gemini.paused) return fail(404, 'NOT_FOUND', 'No summary')
    if (failing('summary')) return unavailable()
    const items = mockClusterArticles(decodeURIComponent(summary[1]), now)
    if (!items) return fail(404, 'NOT_FOUND', 'Cluster not found')
    return ok({
      text: 'Đây là đoạn tóm tắt minh họa của backend giả, không phải do AI viết. Bản thật dài tối đa 3 câu và chỉ dựa vào tiêu đề cùng đoạn mô tả của các bài báo bên dưới.',
      articles: items.slice(0, 3).map(({ title, publisher, url }) => ({ title, publisher, url })),
      createdAt: new Date(now).toISOString(),
    })
  }

  const detail = /^\/api\/analyses\/([^/]+)$/.exec(path)
  if (method === 'GET' && detail) {
    if (!user) return unauthorized()
    if (failing('report')) return unavailable()
    const id = decodeURIComponent(detail[1])
    const system = systemAnalysis(id, now)
    if (system) return ok(detailOf(system, 'SYSTEM', [], now))
    // Bài trong Sổ dự đoán là phân tích của hệ thống: "Mở trong workspace" dùng mã này.
    const locked = ledgerDetail(id)
    if (locked) return ok(locked)
    const store = loadStore()
    const { analyses, milestones } = userData(store, user, now)
    saveStore(store)
    const own = analyses.find((a) => a.id === id)
    // Phân tích của người khác cũng trả 404, giống hệt mã không tồn tại.
    return own
      ? ok(detailOf(own, 'USER', milestones, now))
      : fail(404, 'NOT_FOUND', 'Analysis not found')
  }

  if (method === 'GET' && path === '/api/plans') return plansResponse()

  // Cổng thanh toán giả lập: không đăng nhập, tìm người dùng theo mã phiên trả tiền.
  const gateway = /^\/api\/mock-gateway\/([^/]+)$/.exec(path)
  if (gateway) {
    const store = loadStore()
    const records = Object.values(store).flatMap((item) => (item.billing ? [item.billing] : []))
    const response = gatewayResponse(method, gateway[1], body, records, now)
    saveStore(store)
    return response
  }

  if (!path.startsWith('/api/me/')) return null
  const known = [
    '/api/me/quota',
    '/api/me/analyses',
    '/api/me/ledger-results',
    '/api/me/milestones',
    ...BILLING_PATHS,
  ]
  const invoiceDetail = /^\/api\/me\/invoices\/[^/]+$/.test(path)
  if (!known.includes(path) && !invoiceDetail) return null
  if (!user) return unauthorized()

  const store = loadStore()
  const data = userData(store, user, now)
  let response: Response | null = null

  if (method === 'GET' && path === '/api/me/quota') {
    response = failing('quota') ? unavailable() : ok(quotaOf(data, now))
  } else if (method === 'GET' && path === '/api/me/analyses') {
    response = failing('analyses')
      ? unavailable()
      : ok({ items: data.analyses.slice(0, limitParam(params, 5)).map(publicView) })
  } else if (method === 'POST' && path === '/api/me/analyses') {
    response = failing('submit') ? unavailable() : createAnalysis(data, body, now)
  } else if (method === 'GET' && path === '/api/me/ledger-results') {
    const items: LedgerResult[] = data.analyses
      .flatMap((a) =>
        a.scoring?.state === 'SCORED' && a.family
          ? [
              {
                analysisId: a.id,
                title: a.title,
                family: a.family,
                scoredAt: a.scoring.scoredAt,
                window: SCORE_WINDOW,
                evaluatedCount: a.scoring.evaluatedCount,
                directionalHits: a.scoring.directionalHits,
              },
            ]
          : [],
      )
      .sort((x, y) => y.scoredAt.localeCompare(x.scoredAt))
      .slice(0, limitParam(params, 3))
    response = failing('ledger') ? unavailable() : ok({ items })
  } else if (BILLING_PATHS.includes(path) || invoiceDetail) {
    const rows = rowsOf(data, now)
    response = billingResponse(method, path, params, body, data.billing, rows, now)
  } else if (method === 'GET' && path === '/api/me/milestones') {
    const today = isoDate(now)
    const items = data.milestones
      .filter((m) => m.date >= today)
      .sort((x, y) => x.date.localeCompare(y.date))
      .slice(0, limitParam(params, 5))
    response = failing('milestones') ? unavailable() : ok({ items })
  }

  saveStore(store)
  return response
}
