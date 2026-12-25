import { failing } from '@/mocks/mockFlags'
import { ok, unavailable } from '@/mocks/responses'
import type {
  Estimate,
  MethodId,
  ValidationPeriod,
  ValidationReport,
} from '@/types/validation.types'

/**
 * Backtest giả cho trang Kiểm chứng. Mọi sự kiện và con số đều bịa để xem giao diện:
 * tên "Sự kiện mẫu N", nguồn example.com, ngày không trùng đợt thuế quan có thật.
 */

type Row = [
  announcedAt: string,
  companyCount: number,
  spearman: number,
  b: number,
  low: number,
  high: number,
]
type Score = [spearman: number, precisionAt10: number | null]

const estimate = (value: number, low: number, high: number): Estimate => ({ value, low, high })
const round = (n: number) => Math.round(n * 100) / 100

function period(spec: {
  firstEvent: number
  rows: Row[]
  precisionAt10: number
  others: Record<Exclude<MethodId, 'SYSTEM'>, Score>
  coefficient: Estimate
  short: Estimate
  long: Estimate
}): ValidationPeriod {
  const events = spec.rows.map(([announcedAt, companyCount, spearman, b, low, high], i) => ({
    id: `validation-sample-${spec.firstEvent + i}`,
    title: `Sự kiện mẫu ${spec.firstEvent + i}`,
    announcedAt,
    sourceUrl: `https://example.com/validation/sample-event-${spec.firstEvent + i}`,
    companyCount,
    spearman,
    coefficient: estimate(b, low, high),
  }))
  // Spearman của hệ thống là trung bình các sự kiện, để bảng so sánh khớp bảng từng sự kiện.
  const system: Score = [
    round(events.reduce((sum, e) => sum + e.spearman, 0) / events.length),
    spec.precisionAt10,
  ]
  const scores: Record<MethodId, Score> = { SYSTEM: system, ...spec.others }
  return {
    methods: (Object.keys(scores) as MethodId[]).map((id) => ({
      id,
      spearman: scores[id][0],
      precisionAt10: scores[id][1],
    })),
    coefficient: spec.coefficient,
    // Khoảng chính dùng đúng đối tượng hệ số chung của giai đoạn, nên hai số không thể lệch.
    windows: [
      { window: { from: -1, to: 3 }, coefficient: spec.coefficient },
      { window: { from: 0, to: 1 }, coefficient: spec.short },
      { window: { from: -1, to: 5 }, coefficient: spec.long },
    ],
    events,
  }
}

const OUT_OF_SAMPLE_DATES = [
  ['2025-01-22', 42],
  ['2025-03-18', 37],
  ['2025-06-11', 55],
  ['2025-08-20', 48],
  ['2025-10-15', 61],
] as const

function outOfSample(
  values: [spearman: number, b: number, low: number, high: number][],
  rest: Pick<Parameters<typeof period>[0], 'precisionAt10' | 'coefficient' | 'short' | 'long'>,
): ValidationPeriod {
  return period({
    firstEvent: 1,
    rows: values.map((v, i): Row => [...OUT_OF_SAMPLE_DATES[i], ...v]),
    // Ba trường hợp dùng chung dữ liệu và cách so sánh, chỉ khác kết quả của hệ thống.
    others: {
      INDUSTRY: [0.04, null],
      SINGLE_FACTOR: [0.11, 0.46],
      BFS: [0.09, 0.44],
      LLM: [0.15, 0.5],
      RANDOM: [0.01, 0.4],
    },
    ...rest,
  })
}

const outOfSampleByVerdict = {
  INCONCLUSIVE: outOfSample(
    [
      [0.31, 0.42, -0.02, 0.86],
      [0.08, 0.07, -0.38, 0.52],
      [-0.12, -0.16, -0.61, 0.29],
      [0.24, 0.33, -0.05, 0.71],
      [0.14, 0.24, -0.22, 0.7],
    ],
    {
      precisionAt10: 0.48,
      coefficient: estimate(0.18, -0.09, 0.45),
      short: estimate(0.11, -0.07, 0.29),
      long: estimate(0.21, -0.17, 0.59),
    },
  ),
  BEATS_BASELINE: outOfSample(
    [
      [0.41, 0.52, 0.11, 0.93],
      [0.33, 0.37, -0.04, 0.78],
      [0.19, 0.21, -0.26, 0.68],
      [0.38, 0.47, 0.09, 0.85],
      [0.29, 0.39, -0.03, 0.81],
    ],
    {
      precisionAt10: 0.62,
      coefficient: estimate(0.39, 0.14, 0.64),
      short: estimate(0.24, 0.07, 0.41),
      long: estimate(0.43, 0.08, 0.78),
    },
  ),
  DOES_NOT_BEAT: outOfSample(
    [
      [0.06, 0.05, -0.39, 0.49],
      [-0.14, -0.18, -0.63, 0.27],
      [-0.22, -0.31, -0.74, 0.12],
      [0.11, 0.14, -0.24, 0.52],
      [-0.01, -0.02, -0.48, 0.44],
    ],
    {
      precisionAt10: 0.4,
      coefficient: estimate(-0.06, -0.31, 0.19),
      short: estimate(-0.02, -0.19, 0.15),
      long: estimate(-0.09, -0.45, 0.27),
    },
  ),
}

const calibration = period({
  firstEvent: 6,
  rows: [
    ['2018-02-14', 44, 0.36, 0.48, 0.05, 0.91],
    ['2018-05-16', 39, 0.22, 0.27, -0.16, 0.7],
    ['2018-08-21', 58, 0.41, 0.55, 0.18, 0.92],
    ['2018-11-14', 51, 0.15, 0.19, -0.23, 0.61],
    ['2019-02-20', 47, 0.29, 0.38, -0.02, 0.78],
    ['2019-06-19', 63, 0.05, 0.06, -0.34, 0.46],
    ['2019-10-16', 56, 0.33, 0.44, 0.03, 0.85],
  ],
  precisionAt10: 0.57,
  others: {
    INDUSTRY: [0.08, null],
    SINGLE_FACTOR: [0.19, 0.51],
    BFS: [0.17, 0.5],
    LLM: [0.31, 0.6],
    RANDOM: [-0.01, 0.39],
  },
  coefficient: estimate(0.34, 0.12, 0.56),
  short: estimate(0.27, 0.1, 0.44),
  long: estimate(0.3, 0.01, 0.59),
})

function report(verdict: keyof typeof outOfSampleByVerdict): ValidationReport {
  return {
    verdict,
    outOfSample: outOfSampleByVerdict[verdict],
    calibration,
    configVersion: 'sample-config-1',
    frozenAt: '2026-12-10T09:00:00Z',
    ranAt: '2026-12-14T08:00:00Z',
  }
}

/** Kịch bản theo cờ `bfn.mock.validation`. null: chưa chạy backtest. */
export function validationFor(flag: string | null): ValidationReport | null {
  if (flag === 'empty') return null
  if (flag === 'win') return report('BEATS_BASELINE')
  if (flag === 'lose') return report('DOES_NOT_BEAT')
  if (flag === 'calibration-only')
    return { ...report('INCONCLUSIVE'), verdict: null, outOfSample: null }
  return report('INCONCLUSIVE')
}

export function handleValidationRequest(method: string, url: URL): Response | null {
  if (method !== 'GET' || url.pathname !== '/api/validation') return null
  if (failing('validation')) return unavailable()
  let flag: string | null = null
  try {
    flag = localStorage.getItem('bfn.mock.validation')
  } catch {
    /* storage lỗi: dùng dữ liệu mặc định */
  }
  return ok(validationFor(flag))
}
