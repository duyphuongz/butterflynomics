// Copy và dữ liệu minh họa riêng của landing. Chữ dùng chung toàn site nằm ở config/siteContent.ts.
// Nội dung chữ của trang chủ.

import type { Language } from '@/hooks/useLanguage'
import type { Evidence, GraphEdge, GraphNode, ReportRow, Rich } from '@/types/content.types'

export const hero = {
  label: 'GraphRAG cho tin kinh tế Mỹ',
  title: 'Một tin kinh tế. Cả một chuỗi tác động.',
  lead: 'Butterflynomics đọc một sự kiện như thuế quan, lãi suất hay lệnh cấm vận, rồi lần theo từng mắt xích: sự kiện chạm vào ngành nào, ngành ấy kéo theo doanh nghiệp nào, và mỗi liên kết dựa trên bằng chứng gì.',
  slogan: 'First the panic. Then the pattern.',
  form: {
    ariaLabel: 'Phân tích một bài báo',
    label: 'Dán link hoặc nội dung bài báo',
    placeholder: 'https://… hoặc dán đoạn văn bản',
    submit: 'Phân tích',
    hint: 'Hỗ trợ bài báo tiếng Anh về thị trường Mỹ. Mỗi lần phân tích mất khoảng dự kiến 30–60 giây.',
    noticeTitle: 'Chưa có bản demo',
    notice: 'Bản demo đang được phát triển.',
    noticeLink: 'Theo dõi tiến độ trên GitHub',
  },
  graphTitle: 'Bản đồ lan truyền',
}

export const how = {
  label: 'Cách hoạt động',
  title: 'Từ một bài báo đến một bản đồ có bằng chứng',
  lead: 'Bốn bước, mỗi bước để lại dấu vết có thể kiểm tra lại.',
  steps: [
    {
      n: '01',
      title: 'Đọc sự kiện',
      body: [
        'Tách bài báo thành sự kiện có cấu trúc: loại sự kiện, đối tượng bị nhắm tới, mức độ, thời điểm hiệu lực.',
      ] as Rich,
    },
    {
      n: '02',
      title: 'Liên kết thực thể',
      body: [
        'Gắn sự kiện vào ',
        {
          term: 'đồ thị tri thức',
          def: 'Mạng lưới quan hệ giữa ngành, sản phẩm, công ty.',
        },
        ' dựng từ báo cáo ',
        {
          term: '10-K',
          def: 'Báo cáo thường niên bắt buộc của công ty niêm yết Mỹ.',
        },
        '.',
      ] as Rich,
    },
    {
      n: '03',
      title: 'Lần theo kênh truyền dẫn',
      body: [
        'Đi qua từng cạnh của đồ thị: chuỗi cung ứng, tỉ trọng doanh thu theo khu vực, đầu vào sản xuất. Cạnh nào cũng có chiều và trọng số.',
      ] as Rich,
    },
    {
      n: '04',
      title: 'Viết báo cáo kèm trích dẫn',
      body: [
        'Tổng hợp thành bản phân tích có mã trích dẫn tới đoạn tài liệu gốc, kèm mục giới hạn và độ tin cậy.',
      ] as Rich,
    },
  ],
}

export const report = {
  label: 'Bản phân tích mẫu',
  title: 'Mỗi con số trỏ về một đoạn tài liệu',
  lead: [
    'Bảng xếp hạng ',
    { term: 'phơi nhiễm', def: 'Mức độ một công ty dính dáng tới cú sốc.' },
    ' không đứng một mình. Bấm vào mã trích dẫn để mở đúng đoạn trong báo cáo gốc đã sinh ra con số đó.',
  ] as Rich,
  sampleNote: '◆ Số liệu trong bảng là ví dụ minh họa cho giao diện.',
  caption: 'Bị ảnh hưởng bởi thuế linh kiện bán dẫn',
  directionLabels: { positive: 'Có lợi', negative: 'Bất lợi', speculative: 'Suy đoán' },
  openEvidence: 'Mở bằng chứng',
  evidenceLabel: 'Bằng chứng',
  columns: {
    company: 'Doanh nghiệp',
    channel: 'Kênh truyền dẫn',
    direction: 'Chiều',
    score: 'Điểm',
    magnitude: 'Độ lớn',
    source: 'Nguồn',
  },
}

export const principles = {
  label: 'Nguyên tắc',
  title: 'Im lặng để thấy mô hình',
  items: [
    {
      title: 'Mọi cạnh có bằng chứng',
      body: 'Không có liên kết nào xuất hiện trên bản đồ nếu không trỏ được về một đoạn tài liệu gốc. Bấm cạnh để mở hộp bằng chứng.',
    },
    {
      title: 'Nói giới hạn trước',
      body: 'Mỗi báo cáo luôn có ba mục: điều gì có thể làm phân tích này sai, độ phủ và độ tin cậy, cần theo dõi tiếp.',
    },
    {
      title: 'Không khuyến nghị đầu tư',
      body: 'Butterflynomics giải thích cơ chế truyền dẫn, không dự đoán giá và không nói nên mua hay bán.',
    },
  ],
}

export const scope = {
  label: 'Phạm vi hiện tại',
  title: 'Bắt đầu hẹp, làm cho đúng',
  lead: 'Bản đầu tiên tập trung vào một thị trường và một nhóm sự kiện, để mỗi kết luận đều kiểm chứng được.',
  items: [
    { term: 'Thị trường', value: 'Cổ phiếu Mỹ', mono: false },
    { term: 'Nền tảng', value: 'Web', mono: false },
    { term: 'Nguồn dữ liệu', value: 'Báo cáo 10-K, tin tức', mono: false },
    { term: 'Loại sự kiện', value: 'Thuế quan, kiểm soát xuất khẩu, lãi suất', mono: false },
    { term: 'Số công ty trong đồ thị', value: '~80', note: ' (mục tiêu MVP)', mono: true },
    { term: 'Trạng thái', value: 'Đang phát triển', mono: false },
  ],
}

export const cta = {
  title: 'Tin tiếp theo, đừng đoán. Lần theo nó.',
  lead: 'Dán một bài báo và xem chuỗi tác động hiện ra kèm bằng chứng.',
  source: 'Xem mã nguồn',
}

// ---- Dữ liệu minh họa -------------------------------------------------------

const ILLUSTRATIVE = 'Đoạn trích minh họa cho giao diện, không phải trích dẫn thật.'
const sampleMonth = '01/2026'
const sampleDate = `${sampleMonth} (minh họa)`

export const evidence: Evidence[] = [
  {
    id: 'e1',
    code: '[1]',
    quote: `${ILLUSTRATIVE} Nội dung nói về nhu cầu thay thế linh kiện nhập khẩu bằng sản xuất trong nước.`,
    source: 'Tài liệu minh họa 1, phần chuỗi cung ứng',
    date: sampleDate,
  },
  {
    id: 'e2',
    code: '[2]',
    quote: `${ILLUSTRATIVE} Nội dung nói về chi phí đầu vào tăng sau khi áp thuế linh kiện.`,
    source: 'Tài liệu minh họa 2, phần chi phí đầu vào',
    date: sampleDate,
  },
  {
    id: 'e3',
    code: '[3]',
    quote: `${ILLUSTRATIVE} Nội dung nói về giá bán lẻ tăng và nhu cầu giảm.`,
    source: 'Tài liệu minh họa 3, phần bán lẻ',
    date: sampleDate,
  },
  {
    id: 'e4',
    code: '[4]',
    quote: `${ILLUSTRATIVE} Liên kết thực thể yếu: tên nhà cung cấp chỉ khớp một phần.`,
    source: 'Tài liệu minh họa 4, phần nhà cung cấp',
    date: sampleDate,
  },
  {
    id: 'e5',
    code: '[5]',
    quote: `${ILLUSTRATIVE} Nội dung nói về nhóm hàng điện tử tiêu dùng chịu thuế mới.`,
    source: 'Tài liệu minh họa 5, danh mục hàng hóa',
    date: sampleDate,
  },
  {
    id: 'e6',
    code: '[6]',
    quote: `${ILLUSTRATIVE} Nội dung nói về kênh bán lẻ điện máy nhập thiết bị đã gắn linh kiện chịu thuế.`,
    source: 'Tài liệu minh họa 6, danh mục hàng hóa',
    date: sampleDate,
  },
  {
    id: 'e7',
    code: '[7]',
    quote: `${ILLUSTRATIVE} Nội dung nói về ngành sản xuất chip trong nước thuộc đối tượng được thay thế hàng nhập.`,
    source: 'Tài liệu minh họa 7, danh mục hàng hóa',
    date: sampleDate,
  },
  {
    id: 'e8',
    code: '[8]',
    quote: `${ILLUSTRATIVE} Nội dung nói về thiết bị công nghiệp, liên hệ với sự kiện còn mờ.`,
    source: 'Tài liệu minh họa 8, danh mục hàng hóa',
    date: sampleDate,
  },
]

export const graph = {
  title: 'Đồ thị lan truyền minh họa từ sự kiện thuế qua ngành tới doanh nghiệp',
  nodes: [
    {
      id: 'ev',
      kind: 'event',
      label: 'Mỹ áp thuế mới lên linh kiện bán dẫn nhập khẩu',
      score: 0.9,
    },
    { id: 's1', kind: 'sector', label: 'Điện tử tiêu dùng', score: 0.7 },
    { id: 's2', kind: 'sector', label: 'Bán lẻ điện máy', score: 0.5 },
    { id: 's3', kind: 'sector', label: 'Sản xuất chip nội địa', score: 0.7 },
    { id: 's4', kind: 'sector', label: 'Thiết bị công nghiệp', score: 0.1 },
    { id: 'c1', kind: 'company', label: 'Hãng lắp ráp thiết bị A', score: 0.5 },
    { id: 'c2', kind: 'company', label: 'Chuỗi bán lẻ B', score: 0.3 },
    { id: 'c3', kind: 'company', label: 'Xưởng đúc C', score: 0.5 },
    { id: 'c4', kind: 'company', label: 'Nhà cung cấp D', score: 0.1 },
  ] satisfies GraphNode[],
  edges: [
    { from: 'ev', to: 's1', direction: 0, weight: 0.7, evidenceId: 'e5' },
    { from: 'ev', to: 's2', direction: 0, weight: 0.5, evidenceId: 'e6' },
    { from: 'ev', to: 's3', direction: 0, weight: 0.7, evidenceId: 'e7' },
    { from: 'ev', to: 's4', direction: 0, weight: 0.1, evidenceId: 'e8' },
    { from: 's1', to: 'c1', direction: -1, weight: 0.27, evidenceId: 'e2' },
    { from: 's2', to: 'c2', direction: -1, weight: 0.12, evidenceId: 'e3' },
    { from: 's3', to: 'c3', direction: 1, weight: 0.31, evidenceId: 'e1' },
    { from: 's4', to: 'c4', direction: 0, weight: 0.04, evidenceId: 'e4' },
  ] satisfies GraphEdge[],
  legend: {
    exposure: 'Phơi nhiễm:',
    exposureRange: 'thấp đến cao',
    positive: '▲ Có lợi, nét liền',
    negative: '▼ Bất lợi, nét đứt',
    neutral: 'Quan hệ cấu trúc, nét xám',
    thickness: 'Độ dày nét = trọng số cạnh',
  },
  tableCaption: 'Dữ liệu tương đương của bản đồ lan truyền',
  tableHead: {
    from: 'Từ',
    to: 'Đến',
    direction: 'Chiều',
    weight: 'Trọng số',
    evidence: 'Bằng chứng',
  },
  directionLabel: { '1': '▲ Có lợi', '-1': '▼ Bất lợi', '0': '● Cấu trúc' } as Record<
    string,
    string
  >,
}

export const reportRows: ReportRow[] = [
  {
    company: 'Xưởng đúc C',
    ticker: 'CTYC',
    channel: 'Thay thế hàng nhập khẩu',
    kind: 'positive',
    score: 0.31,
    evidenceId: 'e1',
  },
  {
    company: 'Hãng lắp ráp thiết bị A',
    ticker: 'CTYA',
    channel: 'Chi phí đầu vào tăng',
    kind: 'negative',
    score: -0.27,
    evidenceId: 'e2',
  },
  {
    company: 'Chuỗi bán lẻ B',
    ticker: 'CTYB',
    channel: 'Giá bán lẻ, nhu cầu giảm',
    kind: 'negative',
    score: -0.12,
    evidenceId: 'e3',
  },
  {
    company: 'Nhà cung cấp D',
    ticker: 'CTYD',
    channel: 'Liên kết thực thể yếu',
    kind: 'speculative',
    score: 0.04,
    evidenceId: 'e4',
  },
]

// Chỉ đổi phần chữ theo mã định danh. Bảng, đồ thị và hình minh họa dùng chung số liệu.
const vi = { hero, graph, reportRows, evidence, report }

const companiesEn: Record<string, Pick<ReportRow, 'company' | 'channel'>> = {
  CTYC: { company: 'Chip Foundry C', channel: 'Domestic alternatives to imports' },
  CTYA: { company: 'Device Assembler A', channel: 'Higher input costs' },
  CTYB: { company: 'Retail Chain B', channel: 'Higher prices, lower demand' },
  CTYD: { company: 'Supplier D', channel: 'Weak supplier match' },
}

const nodesEn: Record<string, string> = {
  ev: 'US imposes new tariffs on imported chip components',
  s1: 'Consumer electronics',
  s2: 'Electronics retail',
  s3: 'Domestic chip production',
  s4: 'Industrial equipment',
  c1: companiesEn.CTYA.company,
  c2: companiesEn.CTYB.company,
  c3: companiesEn.CTYC.company,
  c4: companiesEn.CTYD.company,
}

const evidenceEn: Record<string, Pick<Evidence, 'quote' | 'source'>> = {
  e1: {
    quote: 'Domestic production could replace imported components.',
    source: 'Sample document 1, supply chain section',
  },
  e2: {
    quote: 'Tariffs on components raise input costs.',
    source: 'Sample document 2, input costs section',
  },
  e3: {
    quote: 'Retail prices rise and demand falls.',
    source: 'Sample document 3, retail section',
  },
  e4: {
    quote: 'The link is uncertain because the supplier name matches only in part.',
    source: 'Sample document 4, suppliers section',
  },
  e5: {
    quote: 'The new tariffs apply to consumer electronics.',
    source: 'Sample document 5, product list',
  },
  e6: {
    quote: 'Electronics retailers import devices that contain components subject to tariffs.',
    source: 'Sample document 6, product list',
  },
  e7: {
    quote: 'Domestic chipmakers could supply alternatives to imported components.',
    source: 'Sample document 7, product list',
  },
  e8: {
    quote: 'The link between industrial equipment and the new tariffs remains unclear.',
    source: 'Sample document 8, product list',
  },
}

const en: typeof vi = {
  hero: {
    label: 'GraphRAG for US economic news',
    title: 'One economic headline. A chain of effects.',
    lead: 'Butterflynomics traces how tariffs, interest rates or sanctions affect industries and companies, with evidence for each link.',
    slogan: hero.slogan,
    form: {
      ariaLabel: 'Analyze an article',
      label: 'Paste an article link or text',
      placeholder: 'https://… or paste the article text',
      submit: 'Analyze',
      hint: 'For English articles about the US market. Estimated analysis time is 30–60 seconds.',
      noticeTitle: 'Demo unavailable',
      notice: 'The demo is still in development.',
      noticeLink: 'Follow progress on GitHub',
    },
    graphTitle: 'Impact map',
  },
  graph: {
    title: 'Sample map of how tariffs affect industries and companies',
    nodes: graph.nodes.map((node) => ({ ...node, label: nodesEn[node.id] })),
    edges: graph.edges,
    legend: {
      exposure: 'Exposure',
      exposureRange: 'low to high',
      positive: '▲ Positive, solid line',
      negative: '▼ Negative, dashed line',
      neutral: 'Structural link, gray line',
      thickness: 'Line thickness = link weight',
    },
    tableCaption: 'Impact map data',
    tableHead: {
      from: 'From',
      to: 'To',
      direction: 'Direction',
      weight: 'Weight',
      evidence: 'Evidence',
    },
    directionLabel: { '1': '▲ Positive', '-1': '▼ Negative', '0': '● Structural' },
  },
  reportRows: reportRows.map((row) => ({ ...row, ...companiesEn[row.ticker] })),
  evidence: evidence.map(({ id, code }) => ({
    id,
    code,
    quote: `Illustrative excerpt only. ${evidenceEn[id].quote}`,
    source: evidenceEn[id].source,
    date: `${sampleMonth} (example)`,
  })),
  report: {
    label: 'Sample report',
    title: 'Every score links to a source',
    lead: [
      'The table ranks companies by ',
      { term: 'exposure', def: 'How much an economic shock could affect a company.' },
      '. Select a citation to read the passage behind each score.',
    ],
    sampleNote: '◆ This table uses sample data for illustration only.',
    caption: 'Companies affected by tariffs on semiconductor components',
    directionLabels: { positive: 'Positive', negative: 'Negative', speculative: 'Speculative' },
    openEvidence: 'Open evidence',
    evidenceLabel: 'Evidence',
    columns: {
      company: 'Company',
      channel: 'Transmission channel',
      direction: 'Direction',
      score: 'Score',
      magnitude: 'Magnitude',
      source: 'Source',
    },
  },
}

export function getReportContent(language: Language) {
  return language === 'en' ? en : vi
}
