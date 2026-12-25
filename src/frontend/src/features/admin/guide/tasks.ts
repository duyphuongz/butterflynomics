// Khung của ba việc AI làm (spec 018, mục 2). Không phụ thuộc React, mock cũng dùng.
import type {
  GuideFamily,
  GuideLength,
  GuideReader,
  GuideSampleId,
  GuideTask,
} from '@/types/guide.types'

export const guideTasks: GuideTask[] = ['EXTRACT_EVENT', 'WRITE_REPORT', 'HOT_SUMMARY']

/** Đoạn cuối của URL /workspace/admin/guide/:task, theo bản mẫu. */
export const taskSlugs: Record<GuideTask, string> = {
  EXTRACT_EVENT: 'extract',
  WRITE_REPORT: 'write',
  HOT_SUMMARY: 'summary',
}

export function taskFromSlug(slug: string | undefined) {
  return guideTasks.find((task) => taskSlugs[task] === slug)
}

export const guideSamples: GuideSampleId[] = ['s1', 's2', 's3']
export const guideFamilies: GuideFamily[] = ['TRADE', 'EXPORT_CONTROL', 'INTEREST_RATE']
export const guideReaders: GuideReader[] = ['BEGINNER', 'GENERAL', 'EXPERIENCED']
export const guideLengths: GuideLength[] = ['SHORT', 'MEDIUM', 'LONG']

/** Mỗi việc chỉ có các khối của nó. items: khóa cố định của Guide.items. */
export const taskShape: Record<GuideTask, { families: boolean; items: string[]; style: boolean }> =
  {
    EXTRACT_EVENT: {
      families: true,
      items: ['type', 'actor', 'targets', 'size', 'announced', 'effective'],
      style: false,
    },
    WRITE_REPORT: {
      families: true,
      items: ['summary', 'how', 'company', 'wrong', 'watch'],
      style: true,
    },
    HOT_SUMMARY: { families: false, items: [], style: true },
  }

export const GUIDE_LIMITS = { main: 2000, family: 600, item: 300, example: 300 }
export const MAX_EXAMPLES = 3
/** Bài tự dán để chạy thử. */
export const TEXT_MIN = 200
export const TEXT_MAX = 20000
/** Dưới số này thì chất lượng của phiên bản chưa đủ để so (spec 018, mục 4). */
export const MIN_SAMPLE = 20
