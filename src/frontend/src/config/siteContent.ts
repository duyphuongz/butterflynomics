// Nội dung dùng chung toàn site: nav, footer, tuyên bố giới hạn, 404.
import { GITHUB_URL, LINKEDIN_URL, ROUTES } from '@/config/appConfig'
import { sharedContent } from './sharedContent'
import { useLanguage } from '@/hooks/useLanguage'
import type { Rich } from '@/types/content.types'

export const LIMIT_STATEMENT =
  'Butterflynomics là công cụ phân tích và học tập. Kết quả không phải lời khuyên đầu tư và không dự đoán giá cổ phiếu.'

export const SAMPLE_LABEL = '◆ Ví dụ minh họa, không phải dữ liệu thật'

export const nav = {
  brandLabel: 'Butterflynomics, về đầu trang',
  ariaLabel: 'Điều hướng chính',
  links: [
    { href: '#cach-hoat-dong', label: 'Cách hoạt động' },
    { href: '#bao-cao', label: 'Bản phân tích mẫu' },
    { href: '#nguyen-tac', label: 'Nguyên tắc' },
    { href: '#pham-vi', label: 'Phạm vi' },
  ],
  login: { href: ROUTES.login, label: 'Đăng nhập' },
  signup: { href: ROUTES.signup, label: 'Đăng ký' },
  workspace: { href: ROUTES.workspace, label: 'Không gian làm việc' },
  admin: { href: ROUTES.admin, label: 'Trang quản trị' },
  homeLabel: 'Butterflynomics, về trang chủ',
}

export const footer = {
  noticeTitle: 'Giới hạn của công cụ',
  tagline:
    'Đọc một tin kinh tế, lần theo chuỗi tác động lên ngành và doanh nghiệp Mỹ, mỗi bước kèm bằng chứng.',
  taglineCta: { href: '#bat-dau', label: 'Phân tích một bài báo' },
  columns: [
    {
      id: 'ft-product',
      title: 'Sản phẩm',
      links: [{ href: '#bat-dau', label: 'Phân tích một bài báo' }],
    },
    {
      id: 'ft-method',
      title: 'Phương pháp',
      links: [
        { href: '#cach-hoat-dong', label: 'Cách hoạt động' },
        { href: '#pham-vi', label: 'Độ phủ dữ liệu' },
        { href: '#nguyen-tac', label: 'Giới hạn của phân tích' },
      ],
    },
    {
      id: 'ft-project',
      title: 'Dự án',
      links: [{ href: GITHUB_URL, label: 'Mã nguồn' }],
    },
  ],
  copyright: '© 2026 Nguyễn Phương Duy. Dự án cá nhân, mã nguồn mở.',
  contactLabel: 'Liên hệ',
  contact: [
    { href: GITHUB_URL, label: 'GitHub' },
    { href: LINKEDIN_URL, label: 'LinkedIn' },
  ],
  dataSource: [
    'Dữ liệu doanh nghiệp lấy từ báo cáo ',
    { term: '10-K', def: 'Báo cáo thường niên bắt buộc của công ty niêm yết Mỹ.' },
    ' nộp cho ',
    { term: 'SEC', def: 'Ủy ban Chứng khoán Mỹ.' },
    '.',
  ] as Rich,
  languageLabel: 'Ngôn ngữ',
  themeLabel: 'Màu',
  themeLight: 'Mặc định',
  themeCb: 'Dễ phân biệt màu',
}

export const routeLoading = 'Đang tải trang…'

export const notFound = {
  title: 'Không tìm thấy trang này',
  body: 'Địa chỉ không tồn tại. Quay về trang chủ.',
  home: 'Về trang chủ',
}

const vi = {
  ...sharedContent.vi,
  nav,
  footer,
  LIMIT_STATEMENT,
  SAMPLE_LABEL,
  routeLoading,
  notFound,
  ui: {
    empty: 'Chưa có dữ liệu',
    breadcrumb: 'Vị trí hiện tại',
    more: 'Thêm',
    close: 'Đóng',
    sidebar: 'Thanh bên',
    sidebarDescription: 'Điều hướng của không gian làm việc.',
    sidebarShortcut: 'Đóng/mở thanh bên',
  },
}

const en: typeof vi = {
  ...sharedContent.en,
  LIMIT_STATEMENT:
    'Butterflynomics is a tool for analysis and learning. It does not provide investment advice or predict stock prices.',
  SAMPLE_LABEL: '◆ Illustrative example, not real data',
  nav: {
    brandLabel: 'Butterflynomics, back to top',
    ariaLabel: 'Main navigation',
    links: [
      { href: '#cach-hoat-dong', label: 'How it works' },
      { href: '#bao-cao', label: 'Sample analysis' },
      { href: '#nguyen-tac', label: 'Principles' },
      { href: '#pham-vi', label: 'Coverage' },
    ],
    login: { href: ROUTES.login, label: 'Sign in' },
    signup: { href: ROUTES.signup, label: 'Sign up' },
    workspace: { href: ROUTES.workspace, label: 'Workspace' },
    admin: { href: ROUTES.admin, label: 'Admin console' },
    homeLabel: 'Butterflynomics, back to home',
  },
  footer: {
    noticeTitle: 'Limitations',
    tagline:
      'Trace the effects of economic news on US industries and companies, with evidence at every step.',
    taglineCta: { href: '#bat-dau', label: 'Analyze an article' },
    columns: [
      {
        id: 'ft-product',
        title: 'Product',
        links: [{ href: '#bat-dau', label: 'Analyze an article' }],
      },
      {
        id: 'ft-method',
        title: 'Method',
        links: [
          { href: '#cach-hoat-dong', label: 'How it works' },
          { href: '#pham-vi', label: 'Data coverage' },
          { href: '#nguyen-tac', label: 'Limits of the analysis' },
        ],
      },
      { id: 'ft-project', title: 'Project', links: [{ href: GITHUB_URL, label: 'Source code' }] },
    ],
    copyright: '© 2026 Nguyễn Phương Duy. A personal open-source project.',
    contactLabel: 'Contact',
    contact: footer.contact,
    dataSource: [
      'Company data comes from ',
      { term: '10-K', def: 'An annual report required of US public companies.' },
      ' filings with the ',
      { term: 'SEC', def: 'US Securities and Exchange Commission.' },
      '.',
    ],
    languageLabel: 'Language',
    themeLabel: 'Color',
    themeLight: 'Default',
    themeCb: 'Colorblind-friendly',
  },
  routeLoading: 'Loading page…',
  notFound: {
    title: 'Page not found',
    body: 'This address does not exist. Return to the home page.',
    home: 'Back to home',
  },
  ui: {
    empty: 'No data yet',
    breadcrumb: 'Current page',
    more: 'More',
    close: 'Close',
    sidebar: 'Sidebar',
    sidebarDescription: 'Workspace navigation.',
    sidebarShortcut: 'Toggle sidebar',
  },
}

export function useSiteContent() {
  return useLanguage() === 'en' ? en : vi
}
