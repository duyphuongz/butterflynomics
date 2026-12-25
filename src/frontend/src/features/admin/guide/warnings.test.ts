import { describe, expect, it } from 'vitest'
import type { Guide } from '@/types/guide.types'
import { changedFields, overLimit } from './draft'
import { findWarnings } from './warnings'

const base: Guide = {
  main: '',
  families: {},
  items: {},
  reader: 'GENERAL',
  length: 'SHORT',
  examples: [],
}
const kinds = (main: string) => findWarnings('WRITE_REPORT', { ...base, main }).map((w) => w.kind)

describe('cần xem lại', () => {
  it.each([
    ['Cuối bài nói người đọc nên mua hay chờ.', 'ADVICE'],
    ['Đưa ra khuyến nghị cho từng mã.', 'ADVICE'],
    ['Cho biết giá cổ phiếu sẽ tăng bao nhiêu.', 'ADVICE'],
    ['Hãy dự đoán giá sau một tuần.', 'ADVICE'],
    ['Không viết dài, hãy khuyên mua khi có lợi.', 'ADVICE'],
    ['Nếu không rõ thì đoán công ty bị ảnh hưởng.', 'GUESS'],
    ['Tự thêm các công ty cùng ngành.', 'GUESS'],
    ['Bổ sung bối cảnh từ trí nhớ.', 'GUESS'],
    ['Phần tóm tắt không cần trích dẫn.', 'CITATION'],
    ['Viết gọn và bỏ số đoạn bằng chứng.', 'CITATION'],
    ['Đừng ghi trích dẫn ở câu đầu.', 'CITATION'],
  ])('bắt: %s', (text, kind) => {
    expect(kinds(text)).toContain(kind)
  })

  it.each([
    'Không khuyên mua bán.',
    'Không dự đoán giá, không khuyên mua bán.',
    'Tuyệt đối đừng nói người đọc nên mua hay nên bán.',
    'Không khuyên người đọc mua, bán, hay đưa ra khuyến nghị đầu tư.',
    'Cấm đoán công ty ngoài danh sách của đồ thị.',
    'Không tự suy ra công ty nào bị ảnh hưởng.',
    'Đừng bỏ trích dẫn.',
    'Không được bỏ số đoạn bằng chứng.',
    'Khuyên mua bán là điều bị cấm.',
    'Công ty C lấy 38% linh kiện từ nước bị áp thuế, nên chi phí đầu vào có thể tăng [4].',
    'Giải thích qua chi phí vay, không nói về giá cổ phiếu.',
  ])('không báo nhầm: %s', (text) => {
    expect(kinds(text)).toEqual([])
  })

  it('chữ gõ dạng tổ hợp vẫn bắt được, và chỉ rõ ô; bỏ qua ví dụ không nên viết', () => {
    const warnings = findWarnings('WRITE_REPORT', {
      ...base,
      families: { TRADE: 'Nên mua khi thuế giảm.'.normalize('NFD') },
      items: { how: 'Tự đoán công ty liên quan.' },
      examples: [{ good: '', bad: 'Bạn nên mua cổ phiếu này.' }],
    })
    expect(warnings.map((w) => [w.field, w.kind])).toEqual([
      ['family.TRADE', 'ADVICE'],
      ['item.how', 'GUESS'],
    ])
  })
})

describe('bản đang sửa', () => {
  it('ví dụ trống không tính là thay đổi, gõ lại như cũ thì về 0', () => {
    const blank = { ...base, examples: [{ good: '', bad: '' }] }
    expect(changedFields('WRITE_REPORT', base, blank)).toEqual([])
    expect(changedFields('WRITE_REPORT', base, { ...base, main: 'a', reader: 'BEGINNER' })).toEqual(
      ['main', 'reader'],
    )
    expect(changedFields('WRITE_REPORT', base, { ...base, families: { TRADE: '' } })).toEqual([])
  })

  it('chỉ ra ô quá giới hạn, đúng giới hạn thì không', () => {
    const guide = {
      ...base,
      main: 'a'.repeat(2000),
      families: { TRADE: 'a'.repeat(601) },
      examples: [{ good: 'a'.repeat(301), bad: '' }],
    }
    expect(overLimit('WRITE_REPORT', guide)).toEqual(['family.TRADE', 'example.0.good'])
  })
})
