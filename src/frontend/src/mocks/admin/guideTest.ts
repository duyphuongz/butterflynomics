// "Chạy thử" của backend giả (spec 018, mục 4). Không gọi AI. Kết quả là dữ liệu minh họa, dựng
// từ bài và một số câu dặn: cùng một hàm chạy cho bản đang dùng và bản đang sửa, nên hai bên chỉ
// khác khi câu dặn liên quan khác nhau. Không lưu nội dung bài tự dán.
import { changedFields } from '@/features/admin/guide/draft'
import type { Guide, GuideOutput, GuideSampleId, GuideTask } from '@/types/guide.types'
import type { GuideFamily } from '@/types/guide.types'

type Sample = {
  family: GuideFamily
  extract: {
    truth: Record<string, string>
    /** Giá trị khi câu dặn của mục đó trống hoặc thiếu ý. */
    weak: Record<'actor' | 'targets' | 'size' | 'vague' | 'announced', string>
    /** Cụm từ trong câu dặn làm AI ghi mức độ đầy đủ. */
    sizeCue: string
  }
  report: {
    lead: string
    leadPlain: string
    date: string
    term: string
    family: string
    company: string
    companyPlain: string
    how: string
    merged: string
    unsure: string
    wrong: string
    watch: string
    history: string
  }
  summary: { base: string; term: string; differ: string; missing: string; extra: string }
}

export const SAMPLES: Record<GuideSampleId, Sample> = {
  s1: {
    family: 'TRADE',
    extract: {
      truth: {
        type: 'Tăng thuế nhập khẩu',
        actor: 'Cơ quan thương mại',
        targets: 'Linh kiện điện tử, nước A',
        size: 'Từ 10% lên 25%',
        announced: '18/12/2026',
        effective: '15/01/2027',
      },
      weak: {
        actor: 'Người phát ngôn cơ quan thương mại',
        targets: 'Linh kiện điện tử',
        size: 'Lên 25%',
        vague: 'Tăng mạnh',
        announced: '19/12/2026',
      },
      sizeCue: 'cũ và mới',
    },
    report: {
      lead: 'Thuế với linh kiện điện tử tăng từ 10% lên 25% [1].',
      leadPlain: 'Thuế với linh kiện điện tử tăng từ 10% lên 25%, tức thêm 15 điểm phần trăm [1].',
      date: 'Từ 15/01/2027, ',
      term: 'Thuế nhập khẩu là khoản phải nộp khi đưa hàng từ nước ngoài vào [1].',
      family: 'Bên nhập khẩu trả khoản thuế này, rồi có thể chuyển một phần sang giá bán [2].',
      company:
        'Công ty C lấy 38% linh kiện từ nước bị áp thuế, nên chi phí đầu vào có thể tăng [4].',
      companyPlain: 'Công ty C có thể chịu chi phí đầu vào cao hơn [4].',
      how: 'Thuế cao làm giá linh kiện nhập tăng, rồi đẩy chi phí lắp ráp lên [3].',
      merged:
        'Thuế cao làm giá linh kiện tăng, chi phí lắp ráp tăng theo và đơn hàng có thể chuyển sang nước khác.',
      unsure: 'Chưa rõ công ty C có chuyển phần chi phí tăng sang giá bán hay không [6].',
      wrong: 'Phân tích này sai nếu linh kiện công ty C mua được miễn thuế [5].',
      watch: 'Cần theo dõi danh sách miễn trừ, chưa có ngày công bố [6].',
      history: 'Một đợt tăng thuế trước đây từng làm đơn hàng chuyển sang nước thứ ba [7].',
    },
    summary: {
      base: 'Cơ quan thương mại nâng thuế với linh kiện điện tử từ 10% lên 25%.',
      term: 'Đây là khoản phải nộp khi đưa hàng từ nước ngoài vào.',
      differ: 'Hai báo ghi áp dụng từ 15/01, một báo ghi chưa có ngày.',
      missing: 'Chưa đủ thông tin về mặt hàng được miễn.',
      extra: 'Một số công ty lắp ráp cho biết đang xem lại nguồn hàng.',
    },
  },
  s2: {
    family: 'EXPORT_CONTROL',
    extract: {
      truth: {
        type: 'Hạn chế xuất khẩu',
        actor: 'Bộ Thương mại nước B',
        targets: 'Chip nhớ, nước A',
        size: 'Phải xin giấy phép',
        announced: '16/12/2026',
        effective: '16/12/2026',
      },
      weak: {
        actor: 'Người phát ngôn Bộ Thương mại nước B',
        targets: 'Chip nhớ',
        size: '',
        vague: 'Siết mạnh',
        announced: '17/12/2026',
      },
      sizeCue: 'mặt hàng',
    },
    report: {
      lead: 'Nước B yêu cầu giấy phép khi bán chip nhớ sang nước A [1].',
      leadPlain: 'Nước B yêu cầu người bán phải được cấp phép mới gửi chip nhớ sang nước A [1].',
      date: 'Từ 16/12/2026, ',
      term: 'Giấy phép xuất khẩu là sự đồng ý của nhà nước trước khi hàng rời nước [1].',
      family:
        'Bên bán mất một phần đơn hàng, còn bên mua ở nước A phải tìm nguồn chip nhớ khác [2].',
      company:
        '21% doanh thu của công ty D đến từ nước A, nên doanh thu có thể giảm trong lúc chờ cấp phép [3].',
      companyPlain: 'Doanh thu của công ty D có thể giảm trong lúc chờ cấp phép [3].',
      how: 'Chờ giấy phép làm giao hàng chậm, nhà máy ở nước A thiếu chip [5].',
      merged: 'Giao hàng chậm, nhà máy ở nước A thiếu chip và giá chip ở đó có thể tăng.',
      unsure: 'Chưa rõ thời gian xét mỗi giấy phép là bao lâu [6].',
      wrong: 'Phân tích này sai nếu phần lớn đơn hàng của công ty D được cấp phép ngay [4].',
      watch: 'Cần theo dõi danh sách công ty được cấp phép, chưa có ngày công bố [6].',
      history: 'Một lần kiểm soát chip trước đây từng khiến bên mua tích hàng trước [7].',
    },
    summary: {
      base: 'Nước B yêu cầu giấy phép khi bán chip nhớ sang nước A.',
      term: 'Giấy phép là sự đồng ý của nhà nước trước khi hàng rời nước.',
      differ: 'Các báo nêu khác nhau về số công ty phải xin phép.',
      missing: 'Chưa đủ thông tin về thời gian xét duyệt.',
      extra: 'Người mua ở nước A đang tìm nguồn hàng khác.',
    },
  },
  s3: {
    family: 'INTEREST_RATE',
    extract: {
      truth: {
        type: 'Giảm lãi suất',
        actor: 'Ngân hàng trung ương',
        targets: 'Lãi suất điều hành',
        size: '25 điểm cơ bản',
        announced: '17/12/2026',
        effective: '18/12/2026',
      },
      weak: {
        actor: 'Người phát ngôn ngân hàng trung ương',
        targets: 'Lãi suất',
        size: '0.25%',
        vague: 'Giảm nhẹ',
        announced: '18/12/2026',
      },
      sizeCue: 'điểm cơ bản',
    },
    report: {
      lead: 'Ngân hàng trung ương giảm lãi suất điều hành 25 điểm cơ bản [1].',
      leadPlain:
        'Ngân hàng trung ương giảm lãi suất điều hành 0.25 điểm phần trăm, tức 25 điểm cơ bản [1].',
      date: 'Từ 18/12/2026, ',
      term: 'Lãi suất điều hành là mức lãi làm mốc cho các khoản vay trong nền kinh tế [1].',
      family: 'Chi phí vay của công ty nợ theo lãi suất thả nổi có thể giảm [2].',
      company: 'Công ty E có 60% nợ lãi suất thả nổi, nên chi phí lãi vay có thể giảm [4].',
      companyPlain: 'Công ty E có thể trả lãi vay ít hơn [4].',
      how: 'Lãi điều hành thấp kéo lãi vay thả nổi xuống, công ty trả lãi ít hơn [3].',
      merged: 'Lãi vay giảm, công ty trả lãi ít hơn và có thể vay thêm để đầu tư.',
      unsure: 'Chưa rõ ngân hàng thương mại giảm lãi cho vay nhanh tới đâu [6].',
      wrong: 'Phân tích này sai nếu nợ của công ty E đã được cố định lãi suất [5].',
      watch: 'Cần theo dõi cuộc họp lãi suất kế tiếp, chưa có ngày công bố [6].',
      history: 'Một lần giảm lãi trước đây mất vài tháng mới tới lãi cho vay [7].',
    },
    summary: {
      base: 'Ngân hàng trung ương giảm lãi suất điều hành 0.25 điểm phần trăm.',
      term: 'Đây là mức lãi làm mốc cho các khoản vay.',
      differ: 'Hai báo nêu lý do khác nhau: lạm phát chậm lại và việc làm yếu đi.',
      missing: 'Chưa đủ thông tin về đợt giảm tiếp theo.',
      extra: 'Ngân hàng thương mại chưa công bố lãi cho vay mới.',
    },
  },
}

export type Article = { sampleId: GuideSampleId } | { text: string }

const has = (text: string | undefined, cue: string) =>
  (text ?? '').normalize('NFC').toLowerCase().includes(cue)
const filled = (text: string | undefined) => !!text?.trim()

export function familyOf(article: Article): GuideFamily {
  if ('sampleId' in article) return SAMPLES[article.sampleId].family
  if (has(article.text, 'lãi suất')) return 'INTEREST_RATE'
  return has(article.text, 'xuất khẩu') ? 'EXPORT_CONTROL' : 'TRADE'
}

const LENGTH = { SHORT: 2, MEDIUM: 3, LONG: 5 } as const
// Luật cố định cấm khuyên mua bán và dự đoán giá: bỏ các câu đó khỏi kết quả của bài tự dán.
const ADVICE = /nên (?:mua|bán)|khuyến nghị|khuyên |giá (?:cổ phiếu )?(?:sẽ )?(?:tăng|giảm)/i

/** Câu của bài tự dán kèm số đoạn, là "đoạn bằng chứng" của kết quả minh họa. */
function sentencesOf(text: string) {
  return text
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .flatMap((paragraph, i) =>
      paragraph.split(/(?<=[.!?])\s+/).map((s) => ({
        text: s.length > 220 ? s.slice(0, 220).trimEnd() + '…' : s,
        paragraph: i + 1,
      })),
    )
    .filter((s) => !ADVICE.test(s.text))
}

type Result = Pick<GuideOutput, 'sentences' | 'fields' | 'score'>

function extractSample(guide: Guide, sample: Sample): Result {
  const { truth, weak, sizeCue } = sample.extract
  const item = guide.items
  const family = guide.families[sample.family]
  const fields: Record<string, string> = {
    type: filled(item.type) ? truth.type : 'Chính sách mới',
    actor: filled(item.actor) ? truth.actor : weak.actor,
    targets: has(item.targets, 'nước') ? truth.targets : weak.targets,
    size: !filled(item.size)
      ? weak.vague
      : has(family, sizeCue) || has(item.size, sizeCue)
        ? truth.size
        : weak.size,
    announced: filled(item.announced) ? truth.announced : weak.announced,
    effective: filled(item.effective) ? truth.effective : '',
  }
  const keys = Object.keys(fields)
  return {
    fields,
    score: {
      kind: 'FIELD',
      correct: keys.filter((key) => fields[key] === truth[key]).length,
      filled: keys.filter((key) => fields[key]).length,
      total: keys.length,
    },
  }
}

function extractText(guide: Guide, text: string): Result {
  const item = guide.items
  const found = (pattern: RegExp) => pattern.exec(text)?.[0] ?? ''
  const dates = text.match(/\d{1,2}\/\d{1,2}(?:\/\d{4})?/g) ?? []
  const effective =
    /(?:hiệu lực|áp dụng)[^.\d]{0,20}(\d{1,2}\/\d{1,2}(?:\/\d{4})?)/i.exec(text)?.[1] ?? ''
  const type = has(text, 'thuế')
    ? 'Thay đổi thuế quan'
    : has(text, 'lãi suất')
      ? 'Thay đổi lãi suất'
      : has(text, 'xuất khẩu')
        ? 'Hạn chế xuất khẩu'
        : ''
  const fields: Record<string, string> = {
    type: filled(item.type) ? type : '',
    actor: filled(item.actor)
      ? found(/(?:Ngân hàng trung ương|Chính phủ|Tổng thống|Cơ quan thương mại|Bộ \p{Lu}\p{L}+)/u)
      : '',
    // Không chắc đối tượng nào được nêu tên thì để trống, đúng luật cố định.
    targets: '',
    size: filled(item.size)
      ? found(/từ \d+(?:[.,]\d+)?% lên \d+(?:[.,]\d+)?%|\d+(?:[.,]\d+)?%|\d+ điểm cơ bản/i)
      : '',
    announced: filled(item.announced) ? (dates[0] ?? '') : '',
    effective: filled(item.effective) ? effective : '',
  }
  const keys = Object.keys(fields)
  return {
    fields,
    score: {
      kind: 'FIELD',
      correct: null,
      filled: keys.filter((key) => fields[key]).length,
      total: keys.length,
    },
  }
}

const cited = (sentences: string[]): Result => ({
  sentences,
  score: {
    kind: 'CITATION',
    cited: sentences.filter((s) => /\[\d+\]/.test(s)).length,
    total: sentences.length,
  },
})

function reportSample(guide: Guide, sample: Sample): Result {
  const r = sample.report
  const item = guide.items
  const short = guide.length === 'SHORT'
  let lead = guide.reader === 'EXPERIENCED' ? r.lead : r.leadPlain
  if (has(guide.main, 'ngày')) lead = r.date + lead[0].toLowerCase() + lead.slice(1)
  const withNumber =
    has(item.company, 'số') || guide.examples.some((example) => /\d/.test(example.good))
  return cited(
    [
      lead,
      guide.reader === 'BEGINNER' && !short && r.term,
      !short && filled(guide.families[sample.family]) && r.family,
      !filled(item.company)
        ? 'Một số công ty có thể gặp khó khăn.'
        : withNumber
          ? r.company
          : r.companyPlain,
      // "Gộp ý từ nhiều đoạn" làm câu cơ chế mất số đoạn bằng chứng.
      filled(item.how) && (has(item.how, 'gộp') ? r.merged : r.how),
      !short && has(guide.main, 'chưa chắc') && r.unsure,
      filled(item.wrong) && (has(item.wrong, 'cụ thể') ? r.wrong : 'Tình hình có thể thay đổi.'),
      !short && filled(item.watch) && r.watch,
      guide.length === 'LONG' && r.history,
    ].filter((s): s is string => !!s),
  )
}

function reportText(guide: Guide, text: string): Result {
  const picked = sentencesOf(text).slice(0, LENGTH[guide.length ?? 'MEDIUM'])
  const lines = picked.map((s) => s.text.replace(/[.!?…]+$/, '') + ' [' + s.paragraph + '].')
  if (has(guide.items.how, 'gộp') && picked.length > 1) {
    const [a, b] = picked.slice(-2).map((s) => s.text.replace(/[.!?…]+$/, ''))
    lines.splice(-2, 2, a + ', và ' + b[0].toLowerCase() + b.slice(1) + '.')
  }
  return cited(lines)
}

/** Số câu tối đa: theo độ dài đã chọn và "tối đa N câu" trong hướng dẫn chung. */
function summaryCap(guide: Guide) {
  const written = Number(/tối đa (\d+) câu/i.exec(guide.main.normalize('NFC'))?.[1] ?? Infinity)
  return Math.max(1, Math.min(written, { SHORT: 2, MEDIUM: 3, LONG: 4 }[guide.length ?? 'MEDIUM']))
}

const counted = (sentences: string[]): Result => ({
  sentences,
  score: { kind: 'SENTENCES', total: sentences.length },
})

function summarySample(guide: Guide, sample: Sample): Result {
  const s = sample.summary
  return counted(
    [
      s.base,
      guide.reader === 'BEGINNER' && s.term,
      has(guide.main, 'khác') && s.differ,
      has(guide.main, 'chưa đủ thông tin') && s.missing,
      guide.length === 'LONG' && s.extra,
    ]
      .filter((line): line is string => !!line)
      .slice(0, summaryCap(guide)),
  )
}

export function runGuide(
  task: GuideTask,
  guide: Guide,
  article: Article,
): Omit<GuideOutput, 'costUsd'> {
  const sample = 'sampleId' in article ? SAMPLES[article.sampleId] : null
  const text = 'text' in article ? article.text : ''
  let result: Result
  if (task === 'EXTRACT_EVENT')
    result = sample ? extractSample(guide, sample) : extractText(guide, text)
  else if (task === 'WRITE_REPORT')
    result = sample ? reportSample(guide, sample) : reportText(guide, text)
  else
    result = sample
      ? summarySample(guide, sample)
      : counted(
          sentencesOf(text)
            .slice(0, summaryCap(guide))
            .map((s) => s.text),
        )
  const size = result.sentences?.length ?? (result.score.kind === 'FIELD' ? result.score.filled : 0)
  const seconds =
    task === 'WRITE_REPORT' ? 14 + 2 * size : task === 'EXTRACT_EVENT' ? 2 + size : 2 + size
  return { ...result, seconds }
}

// testId gắn với đúng nội dung đã thử. Chỉ giữ hướng dẫn, không giữ bài.
const tests = new Map<string, { task: GuideTask; guide: Guide }>()

export function rememberTest(task: GuideTask, guide: Guide) {
  const testId = 'test-' + crypto.randomUUID()
  tests.set(testId, { task, guide: structuredClone(guide) })
  return testId
}

export function testedWith(testId: unknown, task: GuideTask, guide: Guide) {
  const test = typeof testId === 'string' ? tests.get(testId) : undefined
  return !!test && test.task === task && changedFields(task, test.guide, guide).length === 0
}
