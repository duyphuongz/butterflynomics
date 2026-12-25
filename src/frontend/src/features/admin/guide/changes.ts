// Phần thuần cho "xem lại", lịch sử phiên bản và khi người khác vừa lưu.
import type { Change } from '@/components/common/Changes'
import type { Guide, GuideLength, GuideReader, GuideTask } from '@/types/guide.types'
import type { GuideCopy } from './content'
import { changedFields, cleanGuide, fields, type FieldKey } from './draft'
import { fieldLabel } from './format'
import { guideFamilies, taskShape } from './tasks'

/** Chỉ giữ đoạn khác nhau: bỏ các câu đầu và cuối giống nhau (theo bản mẫu 018). */
export function trimSame(a: string, b: string): [string, string] {
  const x = a.split(/(?<=[.!?]\s|\n)/)
  const y = b.split(/(?<=[.!?]\s|\n)/)
  let i = 0
  let j = 0
  while (i < x.length && i < y.length && x[i].trim() === y[i].trim()) i++
  while (j < x.length - i && j < y.length - i && x.at(-1 - j)!.trim() === y.at(-1 - j)!.trim()) j++
  const cut = (parts: string[]) =>
    parts
      .slice(i, parts.length - j)
      .join('')
      .trim()
  return [cut(x), cut(y)]
}

export function diffGuide(t: GuideCopy, task: GuideTask, from: Guide, to: Guide): Change[] {
  const a = fields(task, cleanGuide(from))
  const b = fields(task, cleanGuide(to))
  const named = (key: FieldKey, value: string) => {
    if (!value) return ''
    if (key === 'reader') return t.readers[value as GuideReader]
    return key === 'length' ? t.lengths[value as GuideLength] : value
  }
  return changedFields(task, from, to).map((key) => {
    const [before, after] = trimSame(named(key, a[key] ?? ''), named(key, b[key] ?? ''))
    return {
      label: fieldLabel(t, task, key),
      from: before || t.none,
      to: after || t.none,
    }
  })
}

const sameExamples = (a: Guide, b: Guide) =>
  JSON.stringify(cleanGuide(a).examples) === JSON.stringify(cleanGuide(b).examples)

/**
 * Ghép bản đang sửa lên phiên bản mới của người khác: ô tôi đã sửa so với bản tôi bắt đầu thì giữ
 * của tôi, ô còn lại lấy bản mới. Ví dụ đi theo cả nhóm.
 */
export function rebase(task: GuideTask, base: Guide, mine: Guide, theirs: Guide): Guide {
  const pick = <T>(b: T, m: T, t: T) => (m === b ? t : m)
  const shape = taskShape[task]
  return {
    main: pick(base.main, mine.main, theirs.main),
    families: shape.families
      ? Object.fromEntries(
          guideFamilies.map((f) => [
            f,
            pick(base.families[f] ?? '', mine.families[f] ?? '', theirs.families[f] ?? ''),
          ]),
        )
      : {},
    items: Object.fromEntries(
      shape.items.map((key) => [
        key,
        pick(base.items[key], mine.items[key], theirs.items[key]) ?? '',
      ]),
    ),
    reader: pick(base.reader, mine.reader, theirs.reader),
    length: pick(base.length, mine.length, theirs.length),
    examples: structuredClone((sameExamples(base, mine) ? theirs : mine).examples),
  }
}

/** Ô mà cả hai cùng sửa, khác nhau: tiếp tục thì chữ của tôi thay chữ của họ. */
export function overlapping(task: GuideTask, base: Guide, mine: Guide, theirs: Guide): FieldKey[] {
  const mineChanged = new Set(changedFields(task, base, mine))
  const theirsChanged = changedFields(task, base, theirs)
  const differ = new Set(changedFields(task, mine, theirs))
  return theirsChanged.filter((key) => mineChanged.has(key) && differ.has(key))
}
