/**
 * Backend giả cho kịch bản giả định (spec 012 mục 4 đến 6). Mọi con số tính từ chính báo cáo
 * mẫu, theo cách A: chia cho điểm cao nhất của bản gốc nên điểm giả định được vượt 1.
 *
 * - GET  /api/analyses/{id}/scenario-options
 * - POST /api/analyses/{id}/scenarios
 *
 * Không lưu gì và không đụng sổ lượt. Quyền xem, 401 và 404 lấy đúng từ GET /api/analyses/{id}.
 * Thử lỗi: `bfn.mock.fail` thêm `scenario-options` hoặc `scenario`, ví dụ trong console:
 * localStorage.setItem('bfn.mock.fail', 'scenario')
 */
import type { AnalysisDetail, AnalysisReport, Exposure } from '@/types/analysis.types'
import type { ScenarioOptions, ScenarioRequest, ScenarioResult } from '@/types/scenario.types'
import { failing } from './mockFlags'
import { fail, ok, unavailable, type MockFieldIssue } from './responses'

const exposuresOf = (report: AnalysisReport): Exposure[] => [
  ...(report.ranking?.adverse ?? []),
  ...(report.ranking?.beneficial ?? []),
]

/** "Thêm 25% (số mẫu)" → 25%. Không có số, hoặc số 0, thì không có gì để nhân tỉ lệ. */
function magnitudeOf(text: string | null): ScenarioOptions['magnitude'] {
  const found = /(\d+(?:[.,]\d+)?)\s*(%|điểm cơ bản|basis points?|bps)/i.exec(text ?? '')
  const base = found ? Number(found[1].replace(',', '.')) : 0
  if (!found || base <= 0) return null
  return found[2] === '%'
    ? { base, min: 0, max: Math.max(100, base * 2), step: 1, unit: 'PERCENT' }
    : { base, min: 0, max: Math.max(200, base * 4), step: 25, unit: 'BASIS_POINT' }
}

export function scenarioOptions(report: AnalysisReport): ScenarioOptions {
  return {
    magnitude: magnitudeOf(report.event.magnitude),
    targets: report.event.targets.map((name, i) => ({ id: `target-${i + 1}`, name })),
    industries: exposuresOf(report)
      .filter((row) => row.kind === 'INDUSTRY')
      .map(({ id, name }) => ({ id, name })),
  }
}

/**
 * Phần còn lại của một đối tượng khi bớt đối tượng áp dụng. Báo cáo không ghi mỗi đường đi
 * qua đối tượng nào bao nhiêu, nên đây là tỉ trọng minh họa: cố định theo vị trí trong báo cáo,
 * không đều để thứ hạng đổi được. Tổng mọi phần là 1; phần bị bỏ mất hẳn, không dồn sang đâu.
 */
function keptShare(row: number, targetIds: string[], options: ScenarioOptions) {
  // Giữ đủ thì đúng 1, không cộng số lẻ.
  if (options.targets.every((target) => targetIds.includes(target.id))) return 1
  const weights = options.targets.map((_, column) => 1 + ((row * 3 + column * 5) % 7))
  const kept = weights.filter((_, column) => targetIds.includes(options.targets[column].id))
  return kept.reduce((a, b) => a + b, 0) / weights.reduce((a, b) => a + b, 0)
}

export function scoreScenario(
  report: AnalysisReport,
  { magnitude, targetIds, exemptIndustryIds }: ScenarioRequest,
): ScenarioResult['scores'] {
  const options = scenarioOptions(report)
  const ratio = options.magnitude && magnitude !== null ? magnitude / options.magnitude.base : 1
  const exempt = new Set(
    options.industries.filter((i) => exemptIndustryIds.includes(i.id)).map((i) => i.name),
  )
  return exposuresOf(report).map((row, index) => {
    // Ngành được miễn và mọi đường đi qua ngành đó mất phần của nó.
    const blocked =
      exemptIndustryIds.includes(row.id) ||
      row.path.some(({ from, to }) => exempt.has(from) || exempt.has(to))
    return {
      exposureId: row.id,
      score: blocked ? 0 : row.score * ratio * keptShare(index, targetIds, options),
    }
  })
}

const stringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string')

function parseRequest(
  body: RequestInit['body'],
  options: ScenarioOptions,
): { request: ScenarioRequest } | { issues: MockFieldIssue[] } {
  let raw: Record<string, unknown> = {}
  try {
    raw = typeof body === 'string' ? (JSON.parse(body) ?? {}) : {}
  } catch {
    /* body hỏng: mọi trường đều thiếu */
  }
  const issues: MockFieldIssue[] = []
  const bad = (field: string, message: string) => issues.push({ field, message })
  const { magnitude, targetIds, exemptIndustryIds } = raw
  const range = options.magnitude
  if (!range) {
    if (magnitude !== null) bad('magnitude', 'must be null')
  } else if (typeof magnitude !== 'number' || !(magnitude >= range.min && magnitude <= range.max)) {
    bad('magnitude', `must be between ${range.min} and ${range.max}`)
  }
  const known = (ids: unknown, list: { id: string }[]) =>
    stringList(ids) && ids.every((id) => list.some((item) => item.id === id))
  if (!known(targetIds, options.targets)) bad('targetIds', 'unknown id')
  else if (options.targets.length && !(targetIds as string[]).length)
    bad('targetIds', 'must not be empty')
  if (!known(exemptIndustryIds, options.industries)) bad('exemptIndustryIds', 'unknown id')
  return issues.length
    ? { issues }
    : { request: { magnitude, targetIds, exemptIndustryIds } as ScenarioRequest }
}

/** null: không phải endpoint của giả định. */
export async function handleScenarioRequest(
  target: string,
  init: RequestInit,
  readAnalysis: (target: string, init: RequestInit) => Response,
): Promise<Response | null> {
  const { pathname } = new URL(target, 'http://mock.local')
  const match = /^\/api\/analyses\/([^/]+)\/(scenario-options|scenarios)$/.exec(pathname)
  const method = (init.method ?? 'GET').toUpperCase()
  if (!match || method !== (match[2] === 'scenarios' ? 'POST' : 'GET')) return null

  const found = readAnalysis(`/api/analyses/${match[1]}`, { headers: init.headers })
  if (!found.ok) return found
  if (failing(method === 'GET' ? 'scenario-options' : 'scenario')) return unavailable()

  const { data } = (await found.json()) as { data: AnalysisDetail }
  if (data.status !== 'COMPLETED' || !data.report.ranking) {
    return fail(409, 'SCENARIO_NOT_SUPPORTED', 'Scenarios are not supported for this analysis')
  }
  const options = scenarioOptions(data.report)
  if (method === 'GET') return ok(options)
  const parsed = parseRequest(init.body, options)
  return 'issues' in parsed
    ? fail(400, 'VALIDATION_FAILED', 'Invalid data', parsed.issues)
    : ok({ scores: scoreScenario(data.report, parsed.request) })
}
