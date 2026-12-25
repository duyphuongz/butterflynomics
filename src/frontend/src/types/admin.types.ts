import type { AnalysisStep } from './analysis.types'
import type { LlmTask } from './provider.types'
import type { AnalysisStatus, EventFamily } from './workspace.types'

export type RunFilter = 'all' | 'low' | 'failed'
export type Range = '24h' | '7d' | '30d'
export type Citations = { cited: number; speculative: number; dropped: number } // tổng = ba số cộng lại
export type JobType = 'NEWS_COLLECT' | 'ANALYZE' | 'SCORE' | 'SEC_INGEST' | 'BACKTEST'
export type Quality = {
  citations: Citations
  durationMs: { median: number; p95: number } | null
  averageCostUsd: number | null // trên các bài đã gọi LLM
}

/** GET /api/admin/metrics?range= */
export type AdminMetrics = {
  generatedAt: string
  budget: { month: string; spentUsd: number; limitUsd: number | null; warnUsd: number | null } // month: 'YYYY-MM'
  costUsd: number
  /** Theo giờ (24h) hoặc theo ngày. Khoảng không có chi phí vẫn trả về với số 0. */
  costSeries: { start: string; systemUsd: number; userUsd: number }[]
  failedAnalyses: number
  quality: Quality
  /** Khoảng liền trước, dài bằng nhau. */
  previous: (Quality & { costUsd: number }) | null
  jobs: {
    type: JobType
    queued: number
    running: number
    failed: number
    lastSucceededAt: string | null
    overdue: boolean | null
  }[] // null: job chạy tay
  recentErrors: {
    id: string
    at: string
    jobType: JobType
    step: string | null
    code: string
    message: string
    attempts: number
    analysisId: string | null
  }[]
  graph: GraphSummary | null // null khi đồ thị chưa có dữ liệu
}

export type GraphSummary = {
  asOf: string
  checkedAt: string
  nodes: number
  edges: number
  companies: { complete: number; total: number }
  checks: {
    kind: 'NO_EVIDENCE' | 'NO_KNOWN_AT' | 'REVENUE_OVER_100' | 'ORPHAN'
    count: number
    nodes: { id: string; name: string }[]
  }[] // tối đa 5
}

/** GET /api/admin/ai?range=&filter=all|low|failed */
export type AdminAi = {
  generatedAt: string
  runs: { total: number; completed: number; failed: number; running: number }
  steps: {
    step: AnalysisStep
    model: string | null
    in: number
    failed: number
    retries: number
    medianMs: number | null
    costUsd: number
  }[] // model null: không gọi LLM
  citationSeries: ({ start: string } & Citations)[]
  promptVersions: ({ name: string; from: string; to: string | null } & Citations)[]
  costs: {
    task: LlmTask
    model: string
    calls: number
    costUsd: number
  }[]
  evaluations: {
    target: 'EVENT' | 'LINKING' | 'RELATION_10K' | 'HOT_NEWS'
    result: {
      at: string
      sample: number
      precision: number | null
      recall: number | null
      accuracy: number | null
    } | null
  }[]
  /** Mới nhất trước, tối đa 20, đã áp bộ lọc. */
  analyses: AdminRunRow[]
}
export type AdminRunRow = {
  id: string
  origin: 'USER' | 'SYSTEM'
  family: EventFamily | null
  status: AnalysisStatus
  step: AnalysisStep | null
  createdAt: string
  durationMs: number | null
  costUsd: number
  citations: Citations | null
}

export type BudgetConfig = {
  monthlyUsd: number
  extraUsd: number
  dailyUsd: number
  autoAnalysesPerDay: number
  userAnalysesPerDay: number
  rungs: { kind: 'WARN' | 'STOP_AUTO' | 'STOP_ALL'; percent: number; enabled: boolean }[]
}

export type AdminCosts = {
  month: string
  asOf: string
  spentUsd: number
  forecastUsd: number | null
  todayUsd: number
  budget: BudgetConfig | null
  /** Đang ngừng tự phân tích bằng tay (POST /api/admin/costs/auto-analysis). */
  autoPaused: boolean
  days: { date: string; costUsd: number }[]
  splits: Record<
    'TASK' | 'MODEL' | 'ORIGIN' | 'PROVIDER',
    { key: string; costUsd: number; count: number | null }[]
  >
  perAnalysisUsd: number | null
  analysisCount: number
  perUser: { users: number; averageUsd: number; maxUsd: number } | null
  wastedUsd: number
  reused: { count: number; savedUsd: number }
  topAnalyses: AdminRunRow[]
  unpricedModels: string[]
}

/** GET /api/admin/analyses/{id} */
export type AdminRun = AdminRunRow & {
  graphAsOf: string | null
  configVersion: string | null
  steps: {
    step: AnalysisStep
    status: 'WAITING' | 'RUNNING' | 'DONE' | 'FAILED' | 'SKIPPED'
    durationMs: number | null
    model: string | null
    promptVersion: string | null
    calls: number
    retries: number
    tokens: { in: number; out: number } | null
    error: { code: string; message: string } | null
    /** Số đếm riêng của từng bước: characters, linked, mentions, validAttempt (lần đầu đúng định dạng), iterations, converged (0/1), nodes, edges, evidence. */
    counts: Record<string, number>
  }[]
  /** Luôn null khi origin = USER. */
  content: {
    title: string
    clusterSize: number | null
    links: { mention: string; node: { id: string; name: string } | null; score: number | null }[]
    topNodes: { id: string; name: string }[]
    uncited: { text: string; dropped: boolean }[]
  } | null
}

export type AdminGraph = GraphSummary & {
  nodesByKind: { kind: NodeKind; count: number }[]
  edgesByType: { type: EdgeType; xbrl: number; llm: number; manual: number }[]
  coverage: { group: string; complete: number; total: number }[]
  confidence: { from: number; to: number; count: number }[] // chỉ quan hệ do LLM trích
  weakest: {
    from: { id: string; name: string }
    to: { id: string; name: string }
    type: EdgeType
    confidence: number
  }[]
  missing: { name: string; kind: NodeKind; analyses: number }[] // chỉ từ bài SYSTEM, 7 ngày
}

/** GET /api/admin/graph/nodes/{id}. Tìm: GET /api/admin/graph/nodes?q= trả về tối đa 10 { id, name, kind }. */
export type AdminNode = {
  id: string
  name: string
  kind: NodeKind
  ticker: string | null
  group: string | null
  asOf: string
  revenueShare: number | null // tổng trọng số REVENUE_FROM, để báo lệch
  edges: {
    id: string
    direction: 'OUT' | 'IN'
    other: { id: string; name: string }
    type: EdgeType
    weight: number | null
    channel: string | null
    sign: 1 | -1 | null
    validFrom: string
    validTo: string | null
    knownAt: string
    extractor: 'XBRL' | 'LLM' | 'MANUAL'
    confidence: number | null
    evidence: { quote: string; document: string; url: string | null }
  }[]
  analyses: { id: string; createdAt: string }[] // chỉ bài SYSTEM, tối đa 10
}
export type AdminNodeMatch = Pick<AdminNode, 'id' | 'name' | 'kind'>
export type NodeKind = 'COMPANY' | 'INDUSTRY' | 'PRODUCT' | 'COUNTRY' | 'POLICY' | 'EVENT'
export type EdgeType =
  | 'REVENUE_FROM'
  | 'SOURCES_FROM'
  | 'SUPPLIES'
  | 'PRODUCES'
  | 'IN_INDUSTRY'
  | 'TARGETS'
  | 'DEBT_SENSITIVITY'
