import type {
  AnalysisReport,
  Channel,
  Citation,
  Claim,
  Coverage,
  Exposure,
  PathEdge,
  RelationType,
  ScoreDetail,
  SourceDocument,
} from '@/types/analysis.types'
import type { HitCount, ScoreWindow } from '@/types/ledger.types'
import type { AnalysisSummary, Milestone } from '@/types/workspace.types'

/**
 * Báo cáo mẫu cho backend giả (spec 011 mục 5.3).
 * Mọi công ty, con số và đoạn trích là hư cấu, tự viết cho mẫu; link dùng example.com.
 * Nội dung cố định theo họ sự kiện, không đọc bài đã gửi.
 */

const DAY = 86_400_000
const dateOf = (iso: string, addDays = 0) =>
  new Date(Date.parse(iso) + addDays * DAY).toISOString().slice(0, 10)

const claim = (text: string, ...citationIds: string[]): Claim => ({ text, citationIds })

/** Gom trích dẫn và nguồn khi viết báo cáo. Gọi `cite` theo thứ tự nào thì số [n] theo thứ tự đó. */
function notebook(analysis: AnalysisSummary) {
  const citations: Citation[] = []
  const sources: SourceDocument[] = []

  function source(doc: SourceDocument) {
    if (!sources.some((s) => s.id === doc.id)) sources.push(doc)
    return doc.id
  }
  function add(sourceId: string, location: string | null, excerpt: string) {
    const id = `c${citations.length + 1}`
    citations.push({ id, sourceId, excerpt, language: 'en', location })
    return id
  }

  return {
    citations,
    sources,
    /** Trích từ bài đang phân tích. */
    article(location: string, excerpt: string) {
      const { source: origin } = analysis
      const pasted = origin.type === 'TEXT'
      const id = source({
        id: 'article',
        title: pasted ? 'Văn bản đã dán' : 'Thông báo mẫu',
        publisher: pasted ? null : 'Nguồn mẫu',
        publishedAt: pasted ? null : dateOf(analysis.createdAt),
        url: pasted ? null : origin.url,
      })
      return add(id, pasted ? null : location, excerpt)
    },
    /** Trích từ báo cáo của một công ty hư cấu. */
    filing(letter: string, location: string, excerpt: string) {
      const id = source({
        id: `filing-${letter.toLowerCase()}`,
        title: `Báo cáo mẫu của Công ty ${letter}`,
        publisher: `Công ty ${letter}`,
        publishedAt: '2026-02-20',
        url: `https://example.com/filings/company-${letter.toLowerCase()}`,
      })
      return add(id, location, excerpt)
    },
    /** Trích từ bảng dữ liệu dùng chung. */
    record(kind: 'events' | 'industries', location: string, excerpt: string) {
      const id = source({
        id: kind,
        title: kind === 'events' ? 'Ghi chép sự kiện mẫu' : 'Phân loại ngành mẫu',
        publisher: 'Nguồn mẫu',
        publishedAt: '2026-01-15',
        url: `https://example.com/records/${kind}`,
      })
      return add(id, location, excerpt)
    },
  }
}

type Hop = [to: string, relation: RelationType, citationId: string]

/** Nối các chặng: `to` của chặng trước là `from` của chặng sau. */
const route = (start: string, ...hops: Hop[]): PathEdge[] =>
  hops.map(([to, relation, citationId], i) => ({
    from: i === 0 ? start : hops[i - 1][0],
    to,
    relation,
    citationId,
  }))

const company = (
  letter: string,
  score: number,
  channel: Channel,
  why: string,
  citationId: string,
  path: PathEdge[],
): Exposure => ({
  id: `company-${letter.toLowerCase()}`,
  kind: 'COMPANY',
  name: `Công ty ${letter}`,
  ticker: `CTY${letter}`,
  score,
  channel,
  explanation: claim(why, citationId),
  path,
})

const industry = (
  id: string,
  name: string,
  score: number,
  channel: Channel,
  why: string,
  citationId: string,
  path: PathEdge[],
): Exposure => ({
  id: `industry-${id}`,
  kind: 'INDUSTRY',
  name,
  ticker: null,
  score,
  channel,
  explanation: claim(why, citationId),
  path,
})

type Context = {
  analysis: AnalysisSummary
  /** Mốc đã lưu của phân tích này. Không tính lại theo giờ hiện tại, để khớp khối Mốc sắp tới. */
  milestones: Milestone[]
}

const effectiveDate = ({ milestones }: Context) =>
  milestones.find((m) => m.kind === 'EFFECTIVE')?.date ?? null

const watch = ({ milestones }: Context, citationId: string): AnalysisReport['watchlist'] =>
  [...milestones]
    .sort((x, y) => x.date.localeCompare(y.date))
    .map((m) => ({ kind: m.kind, date: m.date, description: claim(m.description, citationId) }))

/* ── Thương mại, thuế quan ── */

type TradeWords = {
  /** "Thông báo mẫu áp thêm thuế lên {goods}." */
  goods: string
  goodsNode: string
  goodsEn: string
  /** Cách gọi ngắn của mặt hàng. */
  item: string
  buyers: string
  buyersEn: string
  industries: [string, string]
  targets: string[]
  missing: string[]
  /** Thêm một công ty, để đủ 10 công ty đã chấm điểm. */
  tenCompanies?: boolean
}

const ELECTRONICS: TradeWords = {
  goods: 'một nhóm linh kiện điện tử nhập từ Trung Quốc',
  goodsNode: 'Linh kiện điện tử từ Trung Quốc',
  goodsEn: 'electronic components',
  item: 'linh kiện',
  buyers: 'công ty lắp ráp',
  buyersEn: 'assembly companies',
  industries: ['Lắp ráp thiết bị điện tử', 'Thiết bị mạng'],
  targets: ['Trung Quốc', 'Linh kiện điện tử'],
  missing: ['Linh kiện quang học', 'Mô-đun cảm biến'],
}

const METALS: TradeWords = {
  goods: 'thép và nhôm nhập từ ba đối tác thương mại',
  goodsNode: 'Thép và nhôm nhập khẩu',
  goodsEn: 'steel and aluminum products',
  item: 'thép và nhôm',
  buyers: 'công ty chế tạo',
  buyersEn: 'manufacturing companies',
  industries: ['Phụ tùng ô tô', 'Vật liệu xây dựng'],
  targets: ['Ba đối tác thương mại', 'Thép', 'Nhôm'],
  missing: ['Hợp kim đặc biệt', 'Phế liệu nhôm'],
  tenCompanies: true,
}

const GENERAL_GOODS: TradeWords = {
  goods: 'một nhóm hàng nhập khẩu',
  goodsNode: 'Hàng nhập khẩu trong danh mục',
  goodsEn: 'imported goods',
  item: 'hàng nhập khẩu',
  buyers: 'công ty nhập hàng',
  buyersEn: 'importing companies',
  industries: ['Bán lẻ', 'Thiết bị công nghiệp'],
  targets: ['Nước xuất khẩu', 'Hàng trong danh mục'],
  missing: ['Hàng tiêu dùng lẻ', 'Dịch vụ vận tải'],
}

function tradeReport(context: Context, w: TradeWords): AnalysisReport {
  const { analysis } = context
  const book = notebook(analysis)
  const buyers = w.buyers.charAt(0).toUpperCase() + w.buyers.slice(1)

  const scope = book.article(
    'Mục 2',
    `Sample notice: the additional duty covers listed ${w.goodsEn}.`,
  )
  const a = book.filing(
    'A',
    'Mục rủi ro',
    `Sample filing: a large share of our ${w.goodsEn} is sourced from the covered origin.`,
  )
  const timing = book.article(
    'Mục 5',
    'Sample notice: the rate applies to goods arriving on or after the effective date.',
  )
  const b = book.filing(
    'B',
    'Mục rủi ro',
    'Sample filing: qualifying a replacement supplier takes several quarters.',
  )
  const exclusion = book.article(
    'Mục 7',
    'Sample notice: interested parties may request an exclusion for specific products.',
  )
  const past = book.record(
    'events',
    'Bảng 1',
    `Sample record: ${w.buyersEn} fell more than the broad market from one session before to three sessions after the announcement.`,
  )
  const group1 = book.record(
    'industries',
    'Nhóm 1',
    `Sample classification: ${w.buyersEn} make up most of this group.`,
  )
  const group2 = book.record(
    'industries',
    'Nhóm 2',
    'Sample classification: companies in this group rely on few suppliers.',
  )

  const via = (to: string, relation: RelationType, citationId: string) =>
    route('Thuế bổ sung', [w.goodsNode, 'TARGETS', scope], [to, relation, citationId])
  const buyer = (letter: string, score: number, channel: Channel, why: string, cite: string) =>
    company(letter, score, channel, why, cite, via(`Công ty ${letter}`, 'SOURCES_FROM', cite))
  const maker = (letter: string, score: number, why: string, cite: string) =>
    company(letter, score, 'COMPETITION', why, cite, via(`Công ty ${letter}`, 'PRODUCES', cite))
  const activity = (letter: string, excerpt: string) =>
    book.filing(letter, 'Mục hoạt động', `Sample filing: ${excerpt}`)

  const e = activity('E', `our largest customers are ${w.buyersEn}.`)
  return {
    language: 'vi',
    summary: [
      claim(`Thông báo mẫu áp thêm thuế lên ${w.goods}.`, scope),
      claim(`${buyers} phụ thuộc nguồn ${w.item} này chịu áp lực chi phí đầu vào.`, a),
      claim('Nhà cung cấp có nhà máy ở nước khác có thể nhận thêm đơn hàng.'),
    ],
    event: {
      eventType: 'Tăng thuế nhập khẩu',
      actor: 'Cơ quan thương mại (mẫu)',
      targets: w.targets,
      magnitude: 'Thêm 25% (số mẫu)',
      announcedAt: dateOf(analysis.createdAt),
      effectiveAt: effectiveDate(context),
    },
    coverage: coverage(analysis, 7, 9, w.missing, 'MEDIUM'),
    mechanisms: [
      {
        channel: 'COST',
        claims: [
          claim(
            `Thuế làm tăng giá nhập ${w.item}, rồi truyền sang chi phí của ${w.buyers}.`,
            scope,
            a,
          ),
        ],
      },
      {
        channel: 'SUPPLY',
        claims: [
          claim('Công ty phụ thuộc một nhà cung cấp duy nhất cần thời gian để đổi nguồn.', b),
        ],
      },
    ],
    ranking: {
      adverse: [
        buyer('A', 1, 'COST', `Công ty A nhập phần lớn ${w.item} từ nguồn bị áp thuế.`, a),
        industry(
          '1',
          w.industries[0],
          0.92,
          'COST',
          `Nhiều công ty trong ngành nhập ${w.item} thuộc danh sách bị áp thuế.`,
          group1,
          route(
            'Thuế bổ sung',
            [w.goodsNode, 'TARGETS', scope],
            ['Công ty A', 'SOURCES_FROM', a],
            [w.industries[0], 'IN_INDUSTRY', group1],
          ),
        ),
        buyer('B', 0.64, 'SUPPLY', 'Công ty B cần nhiều quý để duyệt nhà cung cấp thay thế.', b),
        buyer(
          'C',
          0.58,
          'COST',
          `Một phần dây chuyền của Công ty C dùng ${w.item} trong danh sách.`,
          activity('C', `one production line uses ${w.goodsEn} on the covered list.`),
        ),
        industry(
          '2',
          w.industries[1],
          0.55,
          'SUPPLY',
          'Ngành này có ít nhà cung cấp thay thế.',
          group2,
          via(w.industries[1], 'SOURCES_FROM', group2),
        ),
        buyer(
          'D',
          0.41,
          'COST',
          `Công ty D nhập ${w.item} qua nhà phân phối.`,
          activity('D', `${w.goodsEn} are purchased through a distributor.`),
        ),
        company(
          'E',
          0.33,
          'REVENUE',
          `Khách hàng lớn của Công ty E là các ${w.buyers}.`,
          e,
          route(
            'Thuế bổ sung',
            [w.goodsNode, 'TARGETS', scope],
            ['Công ty A', 'SOURCES_FROM', a],
            ['Công ty E', 'REVENUE_FROM', e],
          ),
        ),
        buyer(
          'F',
          0.21,
          'COST',
          `Công ty F chỉ dùng ${w.item} này ở một dòng sản phẩm.`,
          activity('F', 'the affected goods are used in one product line.'),
        ),
        buyer(
          'G',
          0.12,
          'COST',
          `Tỷ trọng ${w.item} nhập của Công ty G nhỏ.`,
          activity('G', 'the affected goods are a small part of total cost.'),
        ),
      ],
      beneficial: [
        maker(
          'H',
          0.38,
          'Công ty H sản xuất mặt hàng cùng loại ở nước không bị áp thuế.',
          activity('H', 'our plants are located outside the covered origin.'),
        ),
        maker(
          'I',
          0.24,
          'Công ty I có nhà máy trong nước cho một phần danh mục.',
          activity('I', 'part of the catalog is produced domestically.'),
        ),
        ...(w.tenCompanies
          ? [
              maker(
                'K',
                0.09,
                'Công ty K sản xuất một mặt hàng có thể thay thế.',
                activity('K', 'one of our products can replace the affected goods.'),
              ),
            ]
          : []),
      ],
    },
    similarEvents: [
      {
        id: 'event-trade-1',
        title: `Đợt áp thuế ${w.item} (sự kiện mẫu)`,
        date: '2024-03-12',
        similarity: claim('Cùng nhóm hàng và cùng kênh chi phí.', past),
        reaction: claim(
          `Từ 1 phiên trước tới 3 phiên sau ngày công bố, nhóm ${w.buyers} giảm mạnh hơn thị trường chung.`,
          past,
        ),
      },
    ],
    caveats: [
      claim(`Danh mục miễn trừ có thể loại một phần ${w.item} khỏi mức thuế.`, exclusion),
      claim('Công ty có thể đã tích trữ hàng trước ngày hiệu lực.'),
    ],
    watchlist: [
      ...watch(context, timing),
      {
        kind: 'OTHER',
        date: null,
        description: claim('Quyết định về danh mục miễn trừ.', exclusion),
      },
    ],
    citations: book.citations,
    sources: book.sources,
  }
}

/* ── Kiểm soát xuất khẩu ── */

function exportControlReport(context: Context): AnalysisReport {
  const { analysis } = context
  const book = notebook(analysis)
  const START = 'Quy định kiểm soát xuất khẩu'
  const CHIPS = 'Chip tính toán tiên tiến'

  const rule = book.article(
    'Mục 1',
    'Sample rule: a license is required to export advanced computing chips to listed destinations.',
  )
  const orders = book.article(
    'Mục 4',
    'Sample rule: the requirement applies to orders signed after the effective date.',
  )
  const past = book.record(
    'events',
    'Bảng 2',
    'Sample record: chip designers fell more than the broad market from one session before to three sessions after the announcement.',
  )
  const group = book.record(
    'industries',
    'Nhóm 3',
    'Sample classification: chip designers earn most of their revenue from this product group.',
  )

  const seller = (letter: string, score: number, why: string, excerpt: string) => {
    const cite = book.filing(letter, 'Mục doanh thu', `Sample filing: ${excerpt}`)
    return company(
      letter,
      score,
      'REVENUE',
      why,
      cite,
      route(START, [CHIPS, 'TARGETS', rule], [`Công ty ${letter}`, 'REVENUE_FROM', cite]),
    )
  }
  const first = seller(
    'A',
    1,
    'Công ty A có phần lớn doanh thu từ chip thuộc danh mục.',
    'a large share of revenue comes from advanced computing chips.',
  )
  const supplier = (letter: string, score: number, why: string, excerpt: string) => {
    const cite = book.filing(letter, 'Mục khách hàng', `Sample filing: ${excerpt}`)
    return company(
      letter,
      score,
      'REVENUE',
      why,
      cite,
      route(
        START,
        [CHIPS, 'TARGETS', rule],
        ['Công ty A', 'REVENUE_FROM', first.path[1].citationId],
        [`Công ty ${letter}`, 'SUPPLIES', cite],
      ),
    )
  }
  const rival = (letter: string, score: number, why: string, excerpt: string) => {
    const cite = book.filing(letter, 'Mục sản phẩm', `Sample filing: ${excerpt}`)
    return company(
      letter,
      score,
      'COMPETITION',
      why,
      cite,
      route(START, [CHIPS, 'TARGETS', rule], [`Công ty ${letter}`, 'PRODUCES', cite]),
    )
  }

  return {
    language: 'vi',
    summary: [
      claim(
        'Quy định mẫu yêu cầu giấy phép khi xuất khẩu chip tiên tiến tới thêm một số nước.',
        rule,
      ),
      claim(
        'Công ty thiết kế chip có doanh thu từ các nước này bị ảnh hưởng trước.',
        first.path[1].citationId,
      ),
      claim('Một phần đơn hàng có thể chuyển sang sản phẩm dưới ngưỡng kiểm soát.'),
    ],
    event: {
      eventType: 'Mở rộng kiểm soát xuất khẩu',
      actor: 'Cơ quan kiểm soát xuất khẩu (mẫu)',
      targets: ['Chip tính toán tiên tiến', 'Các nước mới thêm vào danh sách'],
      magnitude: null,
      announcedAt: dateOf(analysis.createdAt),
      effectiveAt: effectiveDate(context),
    },
    coverage: coverage(analysis, 6, 6, [], 'HIGH'),
    mechanisms: [
      {
        channel: 'REVENUE',
        claims: [
          claim('Đơn hàng cần giấy phép có thể bị chậm hoặc mất.', rule, orders),
          claim('Tác động lan ngược tới nhà cung cấp của công ty thiết kế chip.'),
        ],
      },
      {
        channel: 'COMPETITION',
        claims: [claim('Sản phẩm dưới ngưỡng kiểm soát không cần giấy phép.', rule)],
      },
    ],
    ranking: {
      adverse: [
        first,
        industry(
          '3',
          'Thiết kế chip',
          0.88,
          'REVENUE',
          'Phần lớn doanh thu của ngành đến từ nhóm sản phẩm bị kiểm soát.',
          group,
          route(START, [CHIPS, 'TARGETS', rule], ['Thiết kế chip', 'IN_INDUSTRY', group]),
        ),
        seller(
          'B',
          0.71,
          'Công ty B bán chip cho trung tâm dữ liệu ở các nước trong danh sách.',
          'data center customers in the listed destinations are a key market.',
        ),
        seller(
          'C',
          0.52,
          'Công ty C có một dòng sản phẩm vượt ngưỡng kiểm soát.',
          'one product line exceeds the performance threshold.',
        ),
        supplier(
          'D',
          0.44,
          'Công ty D gia công chip cho Công ty A.',
          'our largest customer designs advanced computing chips.',
        ),
        supplier(
          'E',
          0.36,
          'Công ty E cung cấp bộ nhớ cho chip thuộc danh mục.',
          'memory products are sold to makers of advanced computing chips.',
        ),
        supplier(
          'F',
          0.27,
          'Công ty F đóng gói chip cho Công ty A.',
          'packaging services depend on a small number of chip designers.',
        ),
        supplier(
          'G',
          0.15,
          'Công ty G bán thiết bị kiểm tra chip.',
          'testing equipment orders follow production volume.',
        ),
      ],
      beneficial: [
        rival(
          'H',
          0.31,
          'Công ty H bán chip dưới ngưỡng kiểm soát.',
          'our products are below the performance threshold.',
        ),
        rival(
          'I',
          0.18,
          'Công ty I có sản phẩm thay thế cho một phần nhu cầu.',
          'some customers can use our products as an alternative.',
        ),
        rival(
          'K',
          0.07,
          'Công ty K cung cấp phần mềm giúp dùng chip cấp thấp hơn.',
          'our software improves output on lower-tier chips.',
        ),
      ],
    },
    similarEvents: [
      {
        id: 'event-export-1',
        title: 'Đợt siết xuất khẩu chip (sự kiện mẫu)',
        date: '2024-10-08',
        similarity: claim('Cùng nhóm sản phẩm và cùng kênh doanh thu.', past),
        reaction: claim(
          'Từ 1 phiên trước tới 3 phiên sau ngày công bố, nhóm thiết kế chip giảm mạnh hơn thị trường chung.',
          past,
        ),
      },
    ],
    caveats: [
      claim('Giấy phép vẫn có thể được cấp cho một số đơn hàng.', rule),
      claim('Khách hàng có thể đã đặt hàng sớm để tránh quy định.'),
    ],
    watchlist: watch(context, orders),
    citations: book.citations,
    sources: book.sources,
  }
}

/* ── Lãi suất: tin cậy thấp, không có sự kiện tương tự, không có nhóm hưởng lợi ── */

/** `wide`: thêm công ty cho bài trong Sổ dự đoán, để đủ 10 công ty được chấm. */
function interestRateReport(context: Context, wide = false): AnalysisReport {
  const { analysis } = context
  const book = notebook(analysis)
  const START = 'Lãi suất giữ ở mức cao'
  const DEBT = 'Chi phí vay vốn'

  const decision = book.article(
    'Đoạn 1',
    'Sample statement: the committee decided to keep the target range unchanged.',
  )
  const outlook = book.article(
    'Đoạn 3',
    'Sample statement: future cuts will depend on incoming data.',
  )
  const group = book.record(
    'industries',
    'Nhóm 4',
    'Sample classification: companies in this group carry high levels of debt.',
  )
  const borrower = (letter: string, score: number, why: string, excerpt: string) => {
    const cite = book.filing(letter, 'Mục nợ vay', `Sample filing: ${excerpt}`)
    return company(
      letter,
      score,
      'FINANCING',
      why,
      cite,
      route(START, [DEBT, 'TARGETS', decision], [`Công ty ${letter}`, 'DEBT_SENSITIVITY', cite]),
    )
  }

  return {
    language: 'vi',
    summary: [
      claim('Tuyên bố mẫu giữ nguyên lãi suất và báo hiệu cắt giảm chậm hơn.', decision, outlook),
      claim('Công ty có nhiều nợ lãi suất thả nổi chịu chi phí vốn cao lâu hơn.'),
      claim('Mức ảnh hưởng tới từng công ty còn khó xác định.'),
    ],
    event: {
      eventType: 'Giữ nguyên lãi suất',
      actor: 'Ngân hàng trung ương (mẫu)',
      targets: ['Lãi suất điều hành'],
      magnitude: 'Không đổi',
      announcedAt: dateOf(analysis.createdAt),
      effectiveAt: effectiveDate(context),
    },
    coverage: coverage(
      analysis,
      2,
      6,
      ['Trái phiếu doanh nghiệp', 'Khoản vay thả nổi', 'Tín dụng tiêu dùng', 'Vay mua nhà'],
      'LOW',
    ),
    mechanisms: [
      {
        channel: 'FINANCING',
        claims: [claim('Lãi suất cao giữ chi phí vay của công ty nhiều nợ ở mức cao.', group)],
      },
    ],
    ranking: {
      adverse: [
        borrower(
          'A',
          1,
          'Phần lớn khoản vay của Công ty A có lãi suất thả nổi.',
          'most of our borrowings carry a floating rate.',
        ),
        industry(
          '4',
          'Bất động sản cho thuê',
          0.83,
          'FINANCING',
          'Ngành này dùng nhiều vốn vay.',
          group,
          route(
            START,
            [DEBT, 'TARGETS', decision],
            ['Bất động sản cho thuê', 'DEBT_SENSITIVITY', group],
          ),
        ),
        borrower(
          'B',
          0.47,
          'Công ty B có khoản nợ lớn đáo hạn trong năm tới.',
          'a significant amount of debt matures next year.',
        ),
        ...(wide
          ? (
              [
                ['C', 0.41, 'Công ty C vay ngắn hạn để quay vòng hàng tồn kho.'],
                ['D', 0.35, 'Công ty D tài trợ dự án mới chủ yếu bằng vốn vay.'],
                ['E', 0.29, 'Công ty E phải đảo nợ nhiều lần trong năm.'],
                ['F', 0.22, 'Công ty F có hạn mức tín dụng lãi suất thả nổi.'],
                ['G', 0.16, 'Công ty G bán trả góp bằng vốn đi vay.'],
                ['H', 0.11, 'Công ty H có một phần nhỏ nợ lãi suất thả nổi.'],
              ] as const
            ).map(([letter, score, why]) =>
              borrower(letter, score, why, 'interest expense moves with short-term rates.'),
            )
          : []),
      ],
      beneficial: wide
        ? [
            borrower(
              'I',
              0.19,
              'Công ty I thu thêm lãi từ tiền gửi ngắn hạn.',
              'interest income rises with short-term rates.',
            ),
            borrower(
              'K',
              0.08,
              'Công ty K không vay nợ và đang giữ nhiều tiền mặt.',
              'we hold large cash balances and have no borrowings.',
            ),
          ]
        : [],
    },
    similarEvents: [],
    caveats: [
      claim('Công ty có thể đã mua công cụ phòng ngừa rủi ro lãi suất.'),
      claim('Lộ trình lãi suất có thể đổi theo số liệu mới.', outlook),
    ],
    watchlist: [
      ...watch(context, outlook),
      { kind: 'OTHER', date: null, description: claim('Cuộc họp lãi suất kế tiếp.', outlook) },
    ],
    citations: book.citations,
    sources: book.sources,
  }
}

/* ── Họ Khác: chưa có mô hình truyền dẫn ── */

function otherReport(context: Context): AnalysisReport {
  const { analysis } = context
  const book = notebook(analysis)
  const duty = book.article(
    'Mục 1',
    'Sample rule: covered investors must report certain outbound transactions.',
  )
  const scope = book.article(
    'Mục 4',
    'Sample rule: the scope may be revised after the comment period.',
  )
  return {
    language: 'vi',
    summary: [
      claim('Quy định mẫu yêu cầu báo cáo một số giao dịch.', duty),
      claim('Nghĩa vụ báo cáo áp dụng cho các bên thuộc phạm vi quy định.', duty),
      claim('Chi phí tuân thủ có thể khác nhau nhiều giữa các bên.'),
    ],
    event: {
      eventType: 'Quy định báo cáo',
      actor: 'Cơ quan tài chính (mẫu)',
      targets: [],
      magnitude: null,
      announcedAt: dateOf(analysis.createdAt),
      effectiveAt: effectiveDate(context),
    },
    coverage: coverage(
      analysis,
      1,
      5,
      ['Quỹ đầu tư tư nhân', 'Liên doanh nước ngoài', 'Công nghệ thuộc phạm vi', 'Bên tư vấn'],
      'LOW',
    ),
    mechanisms: [],
    ranking: null,
    similarEvents: [],
    caveats: [claim('Phạm vi áp dụng có thể thay đổi sau giai đoạn góp ý.', scope)],
    watchlist: watch(context, scope),
    citations: book.citations,
    sources: book.sources,
  }
}

const coverage = (
  analysis: AnalysisSummary,
  matched: number,
  total: number,
  missing: string[],
  confidence: Coverage['confidence'],
): Coverage => ({
  matched,
  total,
  missing,
  confidence,
  graphAsOf: dateOf(analysis.createdAt, -1),
})

/**
 * Báo cáo mẫu của một bài trong Sổ dự đoán: đủ công ty để chấm (trừ bài "quá ít công ty"),
 * ngày công bố lấy từ sổ chứ không suy từ giờ tạo (bài khóa muộn, bài không rõ ngày).
 */
export function ledgerReport(
  analysis: AnalysisSummary,
  announcedAt: string | null,
  fewCompanies: boolean,
): AnalysisReport {
  const context: Context = { analysis, milestones: [] }
  const report =
    analysis.family === 'TRADE'
      ? tradeReport(context, { ...ELECTRONICS, tenCompanies: true })
      : analysis.family === 'EXPORT_CONTROL'
        ? exportControlReport(context)
        : interestRateReport(context, !fewCompanies)
  report.event.announcedAt = announcedAt
  for (const source of report.sources) if (source.id === 'article') source.publishedAt = announcedAt
  return report
}

/** Khoảng đo của sổ: từ 1 phiên trước tới 3 phiên sau ngày công bố (spec 013, D4). */
export const SCORE_WINDOW: ScoreWindow = { from: -1, to: 3 }

/**
 * Chi tiết điểm mẫu: chấm `evaluated` công ty có điểm cao nhất trong báo cáo, đúng chiều
 * đúng `hits` công ty. Con số chênh lệch là hư cấu, chỉ có dấu là khớp chiều và kết quả.
 */
export function mockScore(
  report: AnalysisReport,
  scoring: { scoredAt: string; directionalHits: number; evaluatedCount: number },
  baseline: HitCount | null,
): ScoreDetail {
  const { directionalHits: hits, evaluatedCount: evaluated } = scoring
  // Hai danh sách dùng chung một thang điểm; trùng điểm thì nhóm bất lợi đứng trước.
  const companies = [
    ...(report.ranking?.adverse ?? []).map((row) => ({ row, expected: -1 })),
    ...(report.ranking?.beneficial ?? []).map((row) => ({ row, expected: 1 })),
  ]
    .filter(({ row }) => row.kind === 'COMPANY')
    .sort((a, b) => b.row.score - a.row.score)
  if (companies.length < evaluated || hits > evaluated)
    throw new Error(`mockScore: ${hits}/${evaluated} trên ${companies.length} công ty`)
  return {
    scoredAt: scoring.scoredAt,
    window: SCORE_WINDOW,
    companies: companies.slice(0, evaluated).map(({ row, expected }, i) => {
      // Rải đều số công ty đúng chiều trên bảng, ra đúng `hits` công ty.
      const hit = Math.ceil(((i + 1) * hits) / evaluated) > Math.ceil((i * hits) / evaluated)
      const size = (40 + ((i * 7 + hits) % 11) * 23) / 100
      return { exposureId: row.id, abnormalReturnPct: (hit ? expected : -expected) * size, hit }
    }),
    baseline,
  }
}

/** Báo cáo mẫu của một phân tích đã xong. Cùng phân tích thì luôn ra cùng nội dung. */
export function mockReport(analysis: AnalysisSummary, milestones: Milestone[]): AnalysisReport {
  const context = { analysis, milestones: milestones.filter((m) => m.analysisId === analysis.id) }
  switch (analysis.family) {
    case 'TRADE':
      return tradeReport(
        context,
        analysis.id === 'a-demo-1'
          ? ELECTRONICS
          : analysis.id === 'a-demo-5'
            ? METALS
            : GENERAL_GOODS,
      )
    case 'EXPORT_CONTROL':
      return exportControlReport(context)
    case 'INTEREST_RATE':
      return interestRateReport(context)
    default:
      return otherReport(context)
  }
}
