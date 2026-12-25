import { useLanguage } from '@/hooks/useLanguage'
import type { MethodId, ValidationReport } from '@/types/validation.types'

// Chữ của trang Kiểm chứng. Khung công khai và thanh bên cũng nhập tệp này: không nhập component.

type Verdict = NonNullable<ValidationReport['verdict']>

const vi = {
  title: 'Kiểm chứng',
  intro: 'Thử hệ thống trên sự kiện quá khứ rồi so với các cách đơn giản.',
  conclusion: 'Kết luận',
  verdicts: {
    BEATS_BASELINE: 'Trên sự kiện năm 2025, hệ thống xếp hạng tốt hơn cách chỉ dùng một con số.',
    INCONCLUSIVE:
      'Trên sự kiện năm 2025, chưa đủ cơ sở để nói hệ thống tốt hơn cách chỉ dùng một con số.',
    DOES_NOT_BEAT: 'Trên sự kiện năm 2025, hệ thống không tốt hơn cách chỉ dùng một con số.',
  } satisfies Record<Verdict, string>,
  outOfSample: 'Kiểm tra ngoài mẫu (2025)',
  outOfSampleNote: 'Sự kiện không dùng khi chỉnh hệ thống.',
  calibration: 'Hiệu chỉnh (2018–2019)',
  calibrationNote:
    'Các sự kiện này đã dùng để chỉnh hệ thống, nên kết quả tốt ở đây không chứng minh được gì.',
  noPeriod: 'Chưa có kết quả',
  noRun:
    'Chưa có kết quả. Kết quả sẽ được công bố ở đây, kể cả khi hệ thống không hơn cách đơn giản.',
  unavailable: 'Không tính được',

  comparison: 'So sánh các cách',
  comparisonNote: 'Số của mỗi cách là trung bình trên các sự kiện.',
  method: 'Cách',
  spearman: 'Spearman',
  precision: 'precision@10',
  methods: {
    SYSTEM: 'Hệ thống',
    INDUSTRY: 'Cả ngành cùng điểm',
    SINGLE_FACTOR: 'Một con số',
    BFS: 'Đi 2 bước trên đồ thị',
    LLM: 'Hỏi thẳng AI',
    RANDOM: 'Ngẫu nhiên',
  } satisfies Record<MethodId, string>,
  baselineMark: 'Mốc so sánh',
  llmNote: 'AI có thể đã biết kết cục của sự kiện cũ.',

  coefficient: 'Hệ số liên hệ',
  coefficientOfSystem: 'Chỉ tính cho hệ thống.',
  coefficientNote:
    'Số dương: công ty có điểm cao lệch theo chiều dự kiến nhiều hơn. Khoảng chứa số 0: chưa kết luận được.',
  interval: 'Khoảng tin cậy 95%',
  range: (low: string, high: string) => `từ ${low} đến ${high}`,

  windows: 'Đổi khoảng đo',
  windowsNote: 'Hệ số b của hệ thống với ba khoảng ngày khác nhau.',
  window: 'Khoảng đo',
  mainWindow: 'Khoảng chính',
  windowLabel: (from: number, to: number) => {
    const start = from === 0 ? 'Từ ngày công bố' : `Từ ${Math.abs(from)} phiên trước`
    return `${start} tới ${to} phiên sau`
  },

  events: 'Từng sự kiện',
  eventCount: (n: number) => `${n} sự kiện`,
  eventsCaption: (period: string) => `Từng sự kiện: ${period}`,
  event: 'Sự kiện',
  announced: 'Công bố',
  companies: 'Số công ty',
  source: 'Nguồn chính thức',
  sourceOf: (title: string) => `Nguồn chính thức của ${title} (mở tab mới)`,

  terms: {
    spearman: 'Đo hai bảng xếp hạng giống nhau tới đâu, từ −1 đến 1. Số 0 là không liên quan.',
    precision: 'Trong 10 công ty xếp đầu, tỉ lệ công ty thật sự biến động mạnh theo chiều dự kiến.',
    interval: 'Khoảng giá trị hợp với dữ liệu đã đo. Khoảng càng rộng thì con số càng kém chắc.',
    coefficient:
      'Công ty có điểm cao hơn thì giá lệch so với thị trường theo chiều dự kiến thêm bao nhiêu, đã tính tới ngành.',
  },

  how: 'Cách làm',
  steps: [
    'Lấy sự kiện có ngày công bố đã kiểm tra.',
    'Chạy hệ thống chỉ với thông tin có tới ngày đó.',
    'Đo cổ phiếu lệch bao nhiêu so với thị trường.',
    'So thứ hạng với mức lệch.',
  ],
  limits: 'Giới hạn',
  limitList: [
    'Ít sự kiện.',
    'Chủ yếu là tin thương mại.',
    'Tin khác cùng ngày có thể làm nhiễu.',
    'Chỉ khoảng 80 công ty.',
  ],
  future: 'Kiểm tra trên tương lai thật',

  configVersion: 'Phiên bản cấu hình',
  frozenAt: 'Ngày đóng băng',
  ranAt: 'Ngày chạy',
  loading: 'Đang tải kết quả kiểm chứng…',
}

const en: typeof vi = {
  title: 'Validation',
  intro: 'The system is tested on past events and compared with simple methods.',
  conclusion: 'Conclusion',
  verdicts: {
    BEATS_BASELINE: 'On 2025 events, the system ranks better than using a single number.',
    INCONCLUSIVE:
      'On 2025 events, there is not enough evidence to say the system is better than using a single number.',
    DOES_NOT_BEAT: 'On 2025 events, the system is not better than using a single number.',
  },
  outOfSample: 'Out-of-sample test (2025)',
  outOfSampleNote: 'Events not used to tune the system.',
  calibration: 'Calibration (2018–2019)',
  calibrationNote: 'These events were used to tune the system, so good results here prove nothing.',
  noPeriod: 'No results yet',
  noRun:
    'No results yet. They will be published here, even if the system does not beat the simple method.',
  unavailable: 'Cannot calculate',

  comparison: 'Method comparison',
  comparisonNote: "Each method's figures are averages across the events.",
  method: 'Method',
  spearman: 'Spearman',
  precision: 'precision@10',
  methods: {
    SYSTEM: 'This system',
    INDUSTRY: 'Same score across the industry',
    SINGLE_FACTOR: 'A single number',
    BFS: 'Two steps on the graph',
    LLM: 'Ask an AI directly',
    RANDOM: 'Random',
  },
  baselineMark: 'Benchmark',
  llmNote: 'The AI may already know how past events turned out.',

  coefficient: 'Association coefficient',
  coefficientOfSystem: 'Computed for this system only.',
  coefficientNote:
    'Positive: companies with higher scores moved further in the expected direction. An interval containing 0: no conclusion.',
  interval: '95% confidence interval',
  range: (low, high) => `${low} to ${high}`,

  windows: 'Other measurement windows',
  windowsNote: 'Coefficient b of the system over three different day ranges.',
  window: 'Window',
  mainWindow: 'Main window',
  windowLabel: (from, to) => {
    const start =
      from === 0
        ? 'From the announcement day'
        : `From ${Math.abs(from)} session${Math.abs(from) === 1 ? '' : 's'} before`
    return `${start} to ${to} session${to === 1 ? '' : 's'} after`
  },

  events: 'Each event',
  eventCount: (n) => `${n} event${n === 1 ? '' : 's'}`,
  eventsCaption: (period) => `Each event: ${period}`,
  event: 'Event',
  announced: 'Announced',
  companies: 'Companies',
  source: 'Official source',
  sourceOf: (title) => `Official source for ${title} (opens in a new tab)`,

  terms: {
    spearman: 'How similar two rankings are, from −1 to 1. Zero means no relation.',
    precision: 'Of the 10 top-ranked companies, the share that moved strongly as expected.',
    interval: 'Values consistent with the measured data. A wider interval means less certainty.',
    coefficient:
      'How much further a higher-scored company moved from the market in the expected direction, adjusting for industry.',
  },

  how: 'Method',
  steps: [
    'Take events whose announcement date has been checked.',
    'Run the system with only the information available by that date.',
    'Measure how far each stock moved from the market.',
    'Compare the ranking with the size of the moves.',
  ],
  limits: 'Limitations',
  limitList: [
    'Few events.',
    'Mostly trade news.',
    'Other news on the same day can distort results.',
    'Only about 80 companies.',
  ],
  future: 'Check it against the real future',

  configVersion: 'Configuration version',
  frozenAt: 'Frozen on',
  ranAt: 'Run on',
  loading: 'Loading validation results…',
}

export const validationContent = { vi, en }
export const useValidationContent = () => validationContent[useLanguage()]
