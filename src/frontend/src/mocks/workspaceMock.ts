import type {
  AnalysisQuota,
  ClusterArticle,
  AnalysisSummary,
  EventFamily,
  HotNews,
  LedgerResult,
  Milestone,
} from '@/types/workspace.types'
import { DEMO_ACCOUNT } from './demoAccount'
import { fail, ok, unauthorized } from './responses'

/**
 * Backend giả cho trang Tổng quan. Chạy trong `pnpm dev:mock`.
 *
 * - Tài khoản demo có sẵn dữ liệu đủ mọi trạng thái. Tài khoản đăng ký mới không có
 *   phân tích nào, dùng để xem trạng thái "người dùng mới".
 * - Phân tích mới ở trạng thái PROCESSING trong MOCK_PROCESSING_MS rồi chuyển COMPLETED.
 *   Link hoặc văn bản có chữ "fail" thì chuyển FAILED.
 * - Thử lỗi từng khối: đặt localStorage `bfn.mock.fail` = danh sách cách nhau bởi dấu phẩy,
 *   gồm quota, analyses, submit, news, articles, ledger, milestones. Endpoint tương ứng trả 503.
 *   Ví dụ trong console: localStorage.setItem('bfn.mock.fail', 'news,ledger')
 */

const STORE_KEY = 'bfn.mock.workspace'
const FAIL_KEY = 'bfn.mock.fail'
export const MOCK_DAILY_LIMIT = 5
export const MOCK_PROCESSING_MS = 8000
export const MIN_TEXT_LENGTH = 200
export const MAX_TEXT_LENGTH = 20_000

type StoredAnalysis = AnalysisSummary & {
  /** Thời điểm (ms) phân tích giả chạy xong. Chỉ có ở phân tích tạo trong mock. */
  readyAt?: number
}
type UserData = { analyses: StoredAnalysis[]; milestones: Milestone[] }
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

function failing(block: string): boolean {
  try {
    const raw = localStorage.getItem(FAIL_KEY) ?? ''
    return raw
      .split(',')
      .map((s) => s.trim())
      .includes(block)
  } catch {
    return false
  }
}

const unavailable = () => fail(503, 'SERVICE_UNAVAILABLE', 'Mock: service unavailable')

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
      scoring: { state: 'PENDING' },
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
      scoring: { state: 'PENDING' },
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
      description: 'Past milestone: must not appear on the overview page.',
    },
    {
      id: 'm-demo-1',
      analysisId: 'a-demo-1',
      analysisTitle: analyses[0].title,
      kind: 'EFFECTIVE',
      date: isoDate(now + 3 * DAY),
      description: 'New tariff rates apply to goods entering port from this date.',
    },
    {
      id: 'm-demo-2',
      analysisId: 'a-demo-5',
      analysisTitle: analyses[4].title,
      kind: 'DEADLINE',
      date: isoDate(now + 10 * DAY),
      description: 'Deadline for public comments on the exclusion list.',
    },
    {
      id: 'm-demo-3',
      analysisId: 'a-demo-4',
      analysisTitle: analyses[3].title,
      kind: 'EFFECTIVE',
      date: isoDate(now + 24 * DAY),
      description: 'Export control rule applies to orders signed after this date.',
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
function userData(store: Store, user: MockUser, now: number): UserData {
  let data = store[user.email]
  if (!data) {
    data = user.email === DEMO_ACCOUNT.email ? demoData(now) : { analyses: [], milestones: [] }
    store[user.email] = data
  }
  data.analyses = data.analyses.map((a) => (a.readyAt && a.readyAt <= now ? finish(a) : a))
  return data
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
      failure: a.source.type === 'URL' ? 'FETCH_FAILED' : 'NOT_POLICY_NEWS',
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
    scoring: family === 'OTHER' ? null : { state: 'PENDING' },
  }
}

function quotaOf(data: UserData, now: number): AnalysisQuota {
  const dayStart = startOfUtcDay(now)
  const used = data.analyses.filter((a) => Date.parse(a.createdAt) >= dayStart).length
  return { limit: MOCK_DAILY_LIMIT, used, resetsAt: iso(dayStart + DAY) }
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

/* ── Tạo phân tích mới ── */

function parseHttpUrl(value: string | undefined): URL | null {
  try {
    const url = new URL(value ?? '')
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null
  } catch {
    return null
  }
}

function createAnalysis(data: UserData, body: Record<string, string>, now: number): Response {
  const quota = quotaOf(data, now)
  if (quota.used >= quota.limit) {
    // Retry-After: số giây tới lúc có lượt mới (chuẩn HTTP cho 429).
    const retryAfter = Math.max(1, Math.ceil((Date.parse(quota.resetsAt) - now) / 1000))
    return fail(429, 'QUOTA_EXCEEDED', 'Daily analysis quota exceeded', [], {
      'Retry-After': String(retryAfter),
    })
  }
  let analysis: StoredAnalysis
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
  if (body.type === 'URL') {
    const url = parseHttpUrl(body.url)
    if (!url) {
      return fail(400, 'VALIDATION_FAILED', 'Invalid data', [
        { field: 'url', message: 'must be a valid http(s) URL' },
      ])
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
  data.analyses.unshift(analysis)
  return ok(publicView(analysis), 202)
}

/* ── Định tuyến ── */

/**
 * Trả Response nếu request thuộc trang Tổng quan, null nếu không (để mockApi xử lý tiếp).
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
    const news = mockHotNews(now)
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

  if (!path.startsWith('/api/me/')) return null
  const known = [
    '/api/me/quota',
    '/api/me/analyses',
    '/api/me/ledger-results',
    '/api/me/milestones',
  ]
  if (!known.includes(path)) return null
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
                windowTradingDays: 5,
                evaluatedCount: a.scoring.evaluatedCount,
                directionalHits: a.scoring.directionalHits,
              },
            ]
          : [],
      )
      .sort((x, y) => y.scoredAt.localeCompare(x.scoredAt))
      .slice(0, limitParam(params, 3))
    response = failing('ledger') ? unavailable() : ok({ items })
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
