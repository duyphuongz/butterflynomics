/** Chỉ dùng trong test: đọc báo cáo mẫu qua backend giả. */
import { DEMO_ACCOUNT } from '@/mocks/demoAccount'
import { handleWorkspaceRequest } from '@/mocks/workspaceMock'
import type { AnalysisDetail, AnalysisReport } from '@/types/analysis.types'

/** Mọi phân tích mẫu đã hoàn tất và có xếp hạng (a-demo-6 là họ Khác, a-demo-2 lỗi). */
export const RANKED = ['a-demo-1', 'a-demo-3', 'a-demo-4', 'a-demo-5', 'sys-h-1']

export async function testReport(id: string): Promise<AnalysisReport> {
  const response = handleWorkspaceRequest(
    'GET',
    `/api/analyses/${id}`,
    new URLSearchParams(),
    {},
    { userId: 'demo-user', email: DEMO_ACCOUNT.email },
    Date.parse('2026-12-15T12:00:00Z'),
  )!
  const item: AnalysisDetail = (await response.json()).data
  if (item.status !== 'COMPLETED') throw new Error(id)
  return item.report
}
