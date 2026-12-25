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
  workspace: '/workspace',
  admin: '/workspace/admin',
  adminAi: '/workspace/admin/ai',
  adminLive: '/workspace/admin/live',
  adminGuide: '/workspace/admin/guide',
  adminGuideTask: '/workspace/admin/guide/:task',
  adminAnalysis: '/workspace/admin/analyses/:analysisId',
  adminGraph: '/workspace/admin/graph',
  adminNode: '/workspace/admin/graph/:nodeId',
  adminApi: '/workspace/admin/api',
  adminProvider: '/workspace/admin/api/:provider',
  adminCosts: '/workspace/admin/costs',
  adminBudget: '/workspace/admin/costs/budget',
  adminPrices: '/workspace/admin/costs/prices',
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
