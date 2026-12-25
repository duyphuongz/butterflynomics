import { adminRequest } from '@/features/admin/services/adminApi'
import type {
  Guide,
  GuideDetail,
  GuideFamily,
  GuidePreview,
  GuidePublishBody,
  GuideSummary,
  GuideTask,
  GuideTestBody,
  GuideTestResult,
  GuideVersion,
} from '@/types/guide.types'

export function getGuides() {
  return adminRequest<GuideSummary[]>('guides')
}

export function getGuide(task: GuideTask) {
  return adminRequest<GuideDetail>('guides/' + task)
}

export function previewGuide(task: GuideTask, guide: Guide, family: GuideFamily | null) {
  return adminRequest<GuidePreview>('guides/' + task + '/preview', {
    method: 'POST',
    body: { guide, family },
  })
}

export function testGuide(task: GuideTask, body: GuideTestBody) {
  return adminRequest<GuideTestResult>('guides/' + task + '/test', { method: 'POST', body })
}

export function publishGuide(task: GuideTask, body: GuidePublishBody) {
  return adminRequest<GuideVersion>('guides/' + task + '/versions', { method: 'POST', body })
}
