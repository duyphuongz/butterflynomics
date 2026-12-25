// "Cần xem lại" (spec 018, mục 4): dò theo cụm từ nên có thể sót. Chỉ nhắc, không chặn.
// Chỉ dò tiếng Việt, là ngôn ngữ của lời nhắc.
import type { Guide, GuideTask } from '@/types/guide.types'
import { fields, type FieldKey } from './draft'

export type WarningKind = 'ADVICE' | 'GUESS' | 'CITATION'
export type GuideWarning = { field: FieldKey; kind: WarningKind; phrase: string }

// \b không hiểu chữ có dấu, nên chặn biên từ bằng \p{L}.
const word = (source: string) => new RegExp('(?<![\\p{L}])(?:' + source + ')(?![\\p{L}])', 'u')

const PATTERNS: Record<WarningKind, RegExp> = {
  ADVICE: word(
    [
      'nên (?:mua|bán|nắm giữ)',
      'khuyên (?:người đọc |nhà đầu tư )?(?:nên )?(?:mua|bán|nắm giữ|đầu tư)',
      'khuyến nghị (?:mua|bán|nắm giữ|đầu tư)',
      '(?:đưa|đưa ra|thêm|kèm|viết) (?:một )?(?:lời khuyên|khuyến nghị)',
      'lời khuyên đầu tư',
      'giá cổ phiếu (?:sẽ |có thể )?(?:tăng|giảm)',
      'giá sẽ (?:tăng|giảm)',
      '(?:dự đoán|dự báo) (?:được )?giá',
      'giá mục tiêu',
    ].join('|'),
  ),
  // Phần giữa không được chứa "giá": "dự đoán giá cổ phiếu" thuộc nhóm ADVICE.
  GUESS: word(
    [
      '(?:tự )?(?:đoán|suy ra|suy đoán|dự đoán)(?:(?!giá)[^,.;\\n]){0,30}?(?:công ty|cổ phiếu|doanh nghiệp)',
      'tự (?:liệt kê|thêm|chọn|tìm)(?:(?!giá)[^,.;\\n]){0,30}?(?:công ty|cổ phiếu|doanh nghiệp)',
      'liệt kê thêm (?:các )?(?:công ty|cổ phiếu|doanh nghiệp)',
      'từ trí nhớ',
      'kiến thức (?:riêng |sẵn có )?của (?:bạn|mình)',
    ].join('|'),
  ),
  CITATION: word(
    '(?:bỏ|bỏ qua|xóa|xoá|lược|lược bỏ|không cần|khỏi cần|không phải|không|đừng) ' +
      '(?:được )?(?:(?:ghi|thêm|kèm|dùng|viết) )?(?:phần |các )?' +
      '(?:trích dẫn|dẫn nguồn|(?:số )?(?:của )?đoạn bằng chứng|số đoạn)',
  ),
}

// Ngắt mệnh đề: phủ định ở mệnh đề khác không che được cụm từ ở mệnh đề này.
const SENTENCE = /[.!?;\n]+|\s(?:nhưng|hãy|mà|thì)\s/u
// "mua, bán, hay khuyên..." là liệt kê: phủ định ở đầu vẫn áp cho cả chuỗi.
const LIST = /,\s*(?:hay|hoặc)\s/u
const clauses = (text: string) =>
  text.split(SENTENCE).flatMap((part) => (LIST.test(part) ? [part] : part.split(',')))
const NEGATED = /(?<![\p{L}])(?:không(?! chỉ| những)|đừng|chớ|tránh|cấm)(?![\p{L}])/u
const FORBIDDEN_AFTER = /^.{0,20}?(?:không được phép|bị cấm)/u

function match(kind: WarningKind, text: string) {
  for (const clause of clauses(text.normalize('NFC').toLowerCase())) {
    const found = PATTERNS[kind].exec(clause)
    if (!found) continue
    if (NEGATED.test(clause.slice(0, found.index))) continue
    if (FORBIDDEN_AFTER.test(clause.slice(found.index + found[0].length))) continue
    return found[0]
  }
}

export function findWarnings(task: GuideTask, guide: Guide): GuideWarning[] {
  return Object.entries(fields(task, guide)).flatMap(([field, value]) => {
    // Ví dụ "không nên viết" cố ý chứa câu sai.
    if (field === 'reader' || field === 'length' || field.endsWith('.bad')) return []
    return (Object.keys(PATTERNS) as WarningKind[]).flatMap((kind) => {
      const phrase = match(kind, value)
      return phrase ? [{ field, kind, phrase }] : []
    })
  })
}
