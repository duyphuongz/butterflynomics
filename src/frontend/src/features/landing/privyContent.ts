import { useLanguage } from '@/hooks/useLanguage'
import { evidence, reportRows, graph, getReportContent } from './content'

export const intro = {
  name: 'Butterflynomics',
  reportLink: 'Báo cáo mẫu',
  switchToDark: 'Chuyển sang chế độ tối',
  switchToLight: 'Chuyển sang chế độ sáng',
  pauseLabel: 'Dải ngành tạm dừng khi được chọn',
  sectorsLabel: 'Các ngành và hoạt động kinh tế minh họa',
  statsLabel: 'Phạm vi dự án và ví dụ',
  title: 'Một tin kinh tế.',
  emphasis: 'Cả một chuỗi tác động.',
  description:
    'Khi Mỹ thay đổi chính sách, ngành nào chịu ảnh hưởng? Lần theo tác động đến từng doanh nghiệp và xem bằng chứng.',
  sample: 'Xem ví dụ',
  dashboard: 'Tác động theo doanh nghiệp',
  scenario: 'Thuế nhập khẩu linh kiện',
  focus: 'Chi phí đầu vào',
  preview: 'Bản phân tích mẫu',
}

export const sectors = [
  'Bán dẫn',
  'Bán lẻ',
  'Sản xuất',
  'Vận tải',
  'Viễn thông',
  'Điện tử',
  'Phân phối',
  'Công nghệ',
  'Vận tải biển',
  'Cơ khí',
  'Đóng gói',
  'Kho vận',
  'Điện máy',
  'Thiết bị điện',
]

export const cases = [
  {
    id: 'thue',
    style: 'digital',
    title: 'Thuế nhập khẩu',
    description:
      'Khi một linh kiện phải chịu thêm thuế, chi phí tăng ở đâu và ai có thể tìm được nguồn thay thế?',
  },
  {
    id: 'lai-suat',
    style: 'trading',
    title: 'Lãi suất',
    description: 'Khi chi phí vay tăng, doanh nghiệp nào cần vay mới để duy trì sản xuất?',
  },
  {
    id: 'xuat-khau',
    style: 'treasury',
    title: 'Kiểm soát xuất khẩu',
    description: 'Một hạn chế ở nước xuất khẩu có thể làm gián đoạn nguồn nguyên liệu ở nước khác.',
  },
  {
    id: 'doanh-nghiep',
    style: 'banking',
    title: 'Từ ngành đến doanh nghiệp',
    description:
      'Cùng một mức thuế, hãng lắp ráp và nhà sản xuất linh kiện trong nước có thể chịu tác động trái chiều.',
  },
  {
    id: 'nguon',
    style: 'agentic',
    title: 'Đối chiếu nguồn',
    description: 'Mỗi mã trích dẫn trong ví dụ mở ra đoạn tài liệu dùng để giải thích nhận định.',
  },
  {
    id: 'kich-ban',
    style: 'card',
    title: 'Thay đổi giả định',
    description: 'Nếu doanh nghiệp đổi nhà cung cấp, liệu chi phí có còn tăng như trước?',
  },
  {
    id: 'gioi-han-du-lieu',
    style: 'yield',
    title: 'Nhận ra điều chưa rõ',
    description: 'Khi tên nhà cung cấp chỉ khớp một phần, mối liên hệ được đánh dấu là suy đoán.',
  },
]
export const stats = [
  ['1', 'thị trường trọng tâm – Mỹ'],
  ['3', 'nhóm sự kiện dự kiến'],
  [String(reportRows.length), 'doanh nghiệp trong ví dụ'],
  [String(evidence.length), 'đoạn trích minh họa'],
]
export const illustrations = {
  event: graph.nodes[0].label,
  title: 'Từ sự kiện đến doanh nghiệp',
  subtitle: 'qua từng mắt xích',
  source: 'Đoạn tài liệu minh họa',
  partial: 'Tên nhà cung cấp',
  condition: 'Chỉ khớp một phần',
  uncertain: 'Suy đoán',
  loan: 'Chi phí vay',
  loanChange: 'Lãi suất tăng',
}
export const stories = {
  heading: 'Một mức thuế,',
  topic: 'bốn góc nhìn',
  label: 'Giả sử Mỹ tăng thuế nhập khẩu linh kiện bán dẫn.',
  open: 'Xem bảng phân tích',
  close: 'Thu gọn bảng',
  texts: [
    'Đơn hàng có thể chuyển sang nhà sản xuất chip trong nước.',
    'Linh kiện nhập khẩu đắt hơn làm tăng chi phí lắp ráp.',
    'Giá bán lẻ cao hơn có thể khiến người mua trì hoãn đổi thiết bị.',
    'Chưa đủ thông tin để xác nhận mối liên hệ với nhà cung cấp này.',
  ],
}
export const method = {
  heading: 'Mỗi nhận định',
  emphasis: 'đều cần bằng chứng.',
  items: [
    [
      'Đọc sự kiện',
      'Xác định chính sách nào thay đổi, mặt hàng nào liên quan và khi nào có hiệu lực.',
    ],
    ['Tìm bên liên quan', 'Đối chiếu tên doanh nghiệp và sản phẩm với báo cáo thường niên.'],
    [
      'Lần theo tác động',
      'Xem thay đổi về chi phí hoặc nhu cầu có thể lan từ nhà cung cấp đến bên mua ra sao.',
    ],
    ['Kiểm tra lại', 'Đọc đoạn trích, kiểm tra giả định và ghi nhận những điểm còn thiếu dữ liệu.'],
  ],
}
export const invitation = {
  title: 'Đọc tin kinh tế.',
  emphasis: 'Tìm hiểu tác động.',
  body: 'Butterflynomics đang được phát triển. Bạn có thể tạo tài khoản hoặc xem bản phân tích minh họa.',
  signedIn: 'Mở không gian làm việc của bạn hoặc quay lại xem bản phân tích minh họa.',
  signedInAdmin: 'Mở trang quản trị hoặc quay lại xem bản phân tích minh họa.',
}

/** Dấu hỏi giữ đúng trạng thái suy đoán của hàng trong bảng mẫu. */
export function previewScore(row: (typeof reportRows)[number]) {
  const prefix = row.kind === 'speculative' ? '? ' : row.kind === 'negative' ? '−' : '+'
  return prefix + Math.abs(row.score).toFixed(2)
}

const vi = { intro, sectors, cases, stats, illustrations, stories, method, invitation }
const en: typeof vi = {
  intro: {
    name: intro.name,
    reportLink: 'Sample report',
    switchToDark: 'Switch to dark mode',
    switchToLight: 'Switch to light mode',
    sectorsLabel: 'Examples of industries and economic activities',
    pauseLabel: 'The industry ticker pauses on focus',
    statsLabel: 'Project scope and example',
    title: 'One economic event.',
    emphasis: 'A chain of effects.',
    description:
      'When US policy changes, which industries feel the impact? Trace the effects down to individual companies and examine the evidence.',
    sample: 'View example',
    dashboard: 'Impact by company',
    scenario: 'Import tariffs on components',
    focus: 'Input costs',
    preview: 'Sample analysis',
  },
  sectors: [
    'Semiconductors',
    'Retail',
    'Manufacturing',
    'Transport',
    'Telecom',
    'Electronics',
    'Distribution',
    'Technology',
    'Shipping',
    'Engineering',
    'Packaging',
    'Logistics',
    'Appliances',
    'Electrical equipment',
  ],
  cases: [
    {
      ...cases[0],
      title: 'Import tariffs',
      description:
        'When a component faces a new tariff, where do costs rise and who can find another supplier?',
    },
    {
      ...cases[1],
      title: 'Interest rates',
      description:
        'When borrowing costs rise, which companies need new loans to keep production going?',
    },
    {
      ...cases[2],
      title: 'Export controls',
      description:
        'Export restrictions in one country can disrupt the supply of raw materials in another.',
    },
    {
      ...cases[3],
      title: 'From industry to company',
      description:
        'The same tariff can affect an assembler and a domestic component maker in opposite ways.',
    },
    {
      ...cases[4],
      title: 'Check the sources',
      description: 'Each citation in the example opens the passage that supports the claim.',
    },
    {
      ...cases[5],
      title: 'Change assumptions',
      description: 'If the company switches suppliers, will its costs still rise as much?',
    },
    {
      ...cases[6],
      title: 'Spot the gaps',
      description:
        'A partial match on a supplier’s name leaves the connection marked as speculative.',
    },
  ],
  stats: [
    [stats[0][0], 'focus market – the US'],
    [stats[1][0], 'planned event categories'],
    [stats[2][0], 'companies in the example'],
    [stats[3][0], 'sample excerpts'],
  ],
  illustrations: {
    event: getReportContent('en').graph.nodes[0].label,
    title: 'From event to company',
    subtitle: 'one link at a time',
    source: 'Sample excerpt',
    partial: 'Supplier name',
    condition: 'Partial match only',
    uncertain: 'Speculative',
    loan: 'Borrowing costs',
    loanChange: 'Interest rates rise',
  },
  stories: {
    heading: 'One tariff,',
    topic: 'four perspectives',
    label: 'Suppose the US raises tariffs on imported semiconductor components.',
    open: 'View analysis table',
    close: 'Hide analysis table',
    texts: [
      'Orders may shift to domestic chipmakers.',
      'More expensive imported components raise assembly costs.',
      'Higher retail prices may lead shoppers to put off upgrading their devices.',
      'There is too little information to confirm a link to this supplier.',
    ],
  },
  method: {
    heading: 'Every claim',
    emphasis: 'needs evidence.',
    items: [
      [
        'Read the news',
        'Identify the policy change, the goods it affects and when it takes effect.',
      ],
      ['Identify the parties', 'Check company and product names against annual reports.'],
      [
        'Trace the impact',
        'See how changes in cost or demand can travel from a supplier to a buyer.',
      ],
      [
        'Review the evidence',
        'Read the excerpt, check the assumptions and note any gaps in the data.',
      ],
    ],
  },
  invitation: {
    title: 'Read the news.',
    emphasis: 'Trace the impact.',
    body: 'Butterflynomics is in development. You can create an account or explore the sample analysis.',
    signedIn: 'Open your workspace or revisit the sample analysis.',
    signedInAdmin: 'Open the admin console or revisit the sample analysis.',
  },
}

export function useLandingContent() {
  const language = useLanguage()
  const { reportRows, evidence } = getReportContent(language)
  return { ...(language === 'en' ? en : vi), language, reportRows, evidence }
}
