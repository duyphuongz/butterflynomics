// Cấu hình cấp ứng dụng: URL ngoài do tác giả cung cấp, đường dẫn các route.
export const GITHUB_URL = 'https://github.com/duyphuongz'
export const LINKEDIN_URL = 'https://linkedin.com/in/duyphuongz'

/** Nguồn duy nhất cho đường dẫn route; AppRoutes và liên kết nội bộ đều dùng. */
export const ROUTES = {
  home: '/',
  login: '/login',
  signup: '/signup',
  ledger: '/ledger',
  ledgerAnalysis: '/ledger/:analysisId',
  validation: '/validation',
  /** Khu của người dùng: mọi đường dẫn /workspace/** chỉ dành cho vai trò USER. */
  workspace: '/workspace',
  /** Khu của quản trị viên: mọi đường dẫn /admin/** chỉ dành cho vai trò ADMIN. */
  admin: '/admin',
  adminAccount: '/admin/account',
  adminSettings: '/admin/settings',
  adminAi: '/admin/ai',
  adminLive: '/admin/live',
  adminGuide: '/admin/guide',
  adminGuideTask: '/admin/guide/:task',
  adminAnalysis: '/admin/analyses/:analysisId',
  adminGraph: '/admin/graph',
  adminNode: '/admin/graph/:nodeId',
  adminApi: '/admin/api',
  adminProvider: '/admin/api/:provider',
  adminCosts: '/admin/costs',
  adminBudget: '/admin/costs/budget',
  adminPrices: '/admin/costs/prices',
  workspaceAnalysis: '/workspace/analyses/:analysisId',
  workspaceAnalysisMap: '/workspace/analyses/:analysisId/map',
  workspaceAnalysisScenario: '/workspace/analyses/:analysisId/scenario',
  workspaceAccount: '/workspace/account',
  workspaceSettings: '/workspace/settings',
  billing: '/workspace/billing',
  billingPlans: '/workspace/billing/plans',
  billingUsage: '/workspace/billing/usage',
  billingInvoices: '/workspace/billing/invoices',
  billingInvoice: '/workspace/billing/invoices/:id',
  /** Trang cổng thanh toán giả lập, chỉ đăng ký ở chế độ mock. */
  mockCheckout: '/mock-checkout/:sessionId',
} as const

/** Trang đầu tiên của từng vai trò, cũng là nơi về sau khi đăng nhập. */
export const homeOf = (role: 'USER' | 'ADMIN') =>
  role === 'ADMIN' ? ROUTES.admin : ROUTES.workspace

export function billingInvoicePath(id: string) {
  return ROUTES.billingInvoice.replace(':id', encodeURIComponent(id))
}

export function ledgerAnalysisPath(id: string) {
  return ROUTES.ledgerAnalysis.replace(':analysisId', encodeURIComponent(id))
}

export function analysisPath(id: string) {
  return ROUTES.workspaceAnalysis.replace(':analysisId', encodeURIComponent(id))
}

export function analysisMapPath(id: string) {
  return ROUTES.workspaceAnalysisMap.replace(':analysisId', encodeURIComponent(id))
}

export function analysisScenarioPath(id: string) {
  return ROUTES.workspaceAnalysisScenario.replace(':analysisId', encodeURIComponent(id))
}
