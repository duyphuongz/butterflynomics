import { adminDate } from '@/features/admin/format'
import type { Language } from '@/hooks/useLanguage'
import type { GuideFamily, GuideQuality, GuideTask } from '@/types/guide.types'
import { localTime } from '@/utils/workspaceTime'
import type { GuideCopy } from './content'
import type { FieldKey } from './draft'
import { MIN_SAMPLE } from './tasks'

export function qualityText(t: GuideCopy, task: GuideTask, quality: GuideQuality) {
  // Tin nóng chưa có phép đo nào. Hai việc kia đo được nhưng cần đủ mẫu.
  if (!quality) return task === 'HOT_SUMMARY' ? t.notMeasured : t.tooFew
  if (quality.sample < MIN_SAMPLE) return t.tooFew
  return quality.kind === 'CITATION'
    ? t.citationQuality((quality.value * 100).toFixed(1), quality.sample)
    : t.fieldQuality(Math.round(quality.value * 100), quality.sample)
}

export function changedAt(t: GuideCopy, at: string, language: Language) {
  return at ? adminDate(at, language) + ', ' + localTime(at) : t.noDate
}

export function fieldLabel(t: GuideCopy, task: GuideTask, key: FieldKey) {
  const [group, name, side] = key.split('.')
  if (group === 'family') return t.familyShort(t.familyNames[name as GuideFamily])
  if (group === 'item') return t.tasks[task].items[name]
  if (group === 'example') return t.exampleField(Number(name) + 1, side === 'good' ? t.good : t.bad)
  return group === 'reader' ? t.reader : group === 'length' ? t.length : t.main
}
