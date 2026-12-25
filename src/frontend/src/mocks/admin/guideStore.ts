// Kho phiên bản hướng dẫn của backend giả. Chỉ lưu phiên bản và nội dung;
// chất lượng tính lại mỗi lần đọc từ số liệu lượt chạy (guides.ts).
// Đưa vào dùng ghi thêm phiên bản (guides.ts), còn sau khi tải lại. Lịch sử chỉ ghi thêm.
import {
  GUIDE_LIMITS,
  guideFamilies,
  guideLengths,
  guideReaders,
  guideTasks,
  MAX_EXAMPLES,
  taskShape,
} from '@/features/admin/guide/tasks'
import type { Guide, GuideTask, GuideVersion } from '@/types/guide.types'
import { at, promptHistory } from './activity'

export type StoredVersion = Omit<GuideVersion, 'quality'>
/** Mới nhất trước; phần tử đầu là phiên bản đang dùng. */
export type GuideStore = Record<GuideTask, StoredVersion[]>

const write6: Guide = {
  main: 'Viết cho người muốn hiểu chính sách này tác động tới ai và vì sao.\nCâu ngắn, mỗi câu một ý. Thuật ngữ thì giải thích ngay lần đầu.\nNói rõ chỗ nào chắc, chỗ nào chưa chắc.',
  families: {
    TRADE: 'Nói rõ ai trả thuế: bên nhập khẩu trả, rồi có thể chuyển sang giá bán.',
    EXPORT_CONTROL: 'Tách riêng hai phía: bên không được bán và bên không mua được.',
    INTEREST_RATE: 'Giải thích qua chi phí vay, không nói về giá cổ phiếu.',
  },
  items: {
    summary: '3 câu: chuyện gì, tác động đi đường nào, điều chưa chắc nhất.',
    how: 'Mỗi kênh một đoạn, bắt đầu bằng nguyên nhân.',
    company: 'Một câu cho mỗi công ty, nhắc con số trong bằng chứng.',
    wrong: 'Từ 2 đến 4 điều cụ thể. Không viết chung chung kiểu "tình hình có thể thay đổi".',
    watch: 'Mốc có ngày trước, mốc chưa có ngày sau.',
  },
  reader: 'GENERAL',
  length: 'MEDIUM',
  examples: [
    {
      good: 'Công ty C lấy 38% linh kiện từ nước bị áp thuế, nên chi phí đầu vào có thể tăng [4].',
      bad: 'Công ty C chắc chắn sẽ gặp khó khăn lớn.',
    },
  ],
}
const write7: Guide = {
  ...write6,
  items: {
    ...write6.items,
    how: 'Mỗi kênh một đoạn, bắt đầu bằng nguyên nhân. Có thể gộp ý từ nhiều đoạn bằng chứng.',
  },
}
const write5: Guide = { ...write6, length: 'LONG', examples: [] }

const extract3: Guide = {
  main: 'Đọc bài và điền các thông tin về đúng một chính sách chính của bài.\nBài nói nhiều chính sách thì chọn chính sách được nói tới nhiều nhất.\nCác bài nói khác nhau thì lấy theo văn bản chính thức, không có thì để trống.',
  families: {
    TRADE: 'Ghi rõ thuế suất cũ và mới nếu có. Phân biệt thuế đã ký với thuế mới đề xuất.',
    EXPORT_CONTROL:
      'Ghi mặt hàng bị kiểm soát và nước bị áp dụng. Danh sách đen thì ghi tên từng tổ chức.',
    INTEREST_RATE:
      'Mức độ ghi bằng điểm cơ bản. Quyết định giữ nguyên lãi suất cũng là một sự kiện.',
  },
  items: {
    type: 'Một cụm ngắn, ví dụ "Tăng thuế nhập khẩu".',
    actor: 'Cơ quan ra quyết định, không ghi tên người phát ngôn.',
    targets:
      'Nước, mặt hàng, ngành hoặc công ty được nêu tên. Không ghi đối tượng chỉ được đoán là bị ảnh hưởng.',
    size: 'Con số kèm đơn vị. Bài chỉ nói "tăng mạnh" thì để trống.',
    announced: 'Ngày cơ quan công bố, không phải ngày đăng bài.',
    effective: 'Ngày bắt đầu áp dụng. Chưa định ngày thì để trống.',
  },
  reader: null,
  length: null,
  examples: [{ good: 'Mức độ: từ 10% lên 25%', bad: 'Mức độ: tăng rất mạnh' }],
}
const extract2: Guide = {
  ...extract3,
  items: { ...extract3.items, size: 'Con số kèm đơn vị.' },
}

const summary1: Guide = {
  main: 'Tóm tắt tin tức kinh tế bằng tiếng Việt, tối đa 3 câu.\nCác bài nói khác nhau thì nêu rõ chỗ khác. Không đủ thông tin thì nói là chưa đủ thông tin.\nChỉ trả về đoạn tóm tắt, không dùng Markdown.',
  families: {},
  items: {},
  reader: 'GENERAL',
  length: 'SHORT',
  examples: [],
}

// Số phiên bản và ngày của hai việc đầu lấy từ lịch sử dùng chung với trang Hệ thống AI.
function fromHistory(
  history: (typeof promptHistory)['WRITE'],
  guides: Record<string, Guide>,
): StoredVersion[] {
  return history.map(({ name, from }) => ({
    version: Number(name.slice(1)),
    at: from,
    guide: guides[name],
    restoredFrom: null,
  }))
}

function defaults(): GuideStore {
  return structuredClone({
    EXTRACT_EVENT: fromHistory(promptHistory.EXTRACT, { v3: extract3, v2: extract2 }),
    WRITE_REPORT: fromHistory(promptHistory.WRITE, { v7: write7, v6: write6, v5: write5 }),
    HOT_SUMMARY: [{ version: 1, at: at(24, 20, 15), guide: summary1, restoredFrom: null }],
  })
}

const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)
const keysWithin = (value: Record<string, unknown>, allowed: readonly string[]) =>
  Object.keys(value).every((key) => allowed.includes(key))
const text = (value: unknown, max: number) => typeof value === 'string' && value.length <= max

/** Tên các trường sai khuôn hoặc quá số ký tự. Mảng rỗng là hợp lệ. */
export function invalidGuide(task: GuideTask, guide: unknown): string[] {
  const shape = taskShape[task]
  const names = ['main', 'families', 'items', 'reader', 'length', 'examples']
  if (
    !object(guide) ||
    !keysWithin(guide, names) ||
    !names.every((name) => Object.hasOwn(guide, name))
  )
    return ['guide']
  const errors: string[] = []
  if (!text(guide.main, GUIDE_LIMITS.main)) errors.push('main')

  const { families, items, examples } = guide
  if (!object(families) || !keysWithin(families, shape.families ? guideFamilies : []))
    errors.push('families')
  else
    for (const [family, value] of Object.entries(families))
      if (!text(value, GUIDE_LIMITS.family)) errors.push('families.' + family)

  if (
    !object(items) ||
    !keysWithin(items, shape.items) ||
    !shape.items.every((key) => Object.hasOwn(items, key))
  )
    errors.push('items')
  else
    for (const [item, value] of Object.entries(items))
      if (!text(value, GUIDE_LIMITS.item)) errors.push('items.' + item)

  const choice = (value: unknown, options: readonly string[]) =>
    value === null || (shape.style && typeof value === 'string' && options.includes(value))
  if (!choice(guide.reader, guideReaders)) errors.push('reader')
  if (!choice(guide.length, guideLengths)) errors.push('length')

  if (!Array.isArray(examples) || examples.length > MAX_EXAMPLES) errors.push('examples')
  else
    examples.forEach((example: unknown, i) => {
      if (
        !object(example) ||
        !keysWithin(example, ['good', 'bad']) ||
        !text(example.good, GUIDE_LIMITS.example) ||
        !text(example.bad, GUIDE_LIMITS.example)
      )
        errors.push('examples.' + i)
    })
  return errors
}

const whole = (value: unknown) => Number.isSafeInteger(value) && (value as number) > 0

function valid(state: unknown): state is GuideStore {
  return (
    object(state) &&
    guideTasks.every((task) => {
      const versions = state[task]
      return (
        Array.isArray(versions) &&
        versions.length > 0 &&
        versions.every(
          (v: unknown, i) =>
            object(v) &&
            whole(v.version) &&
            (i === 0 || (v.version as number) < (versions[i - 1] as StoredVersion).version) &&
            typeof v.at === 'string' &&
            (v.at === '' || Number.isFinite(Date.parse(v.at))) &&
            (v.restoredFrom === null || whole(v.restoredFrom)) &&
            invalidGuide(task, v.guide).length === 0,
        )
      )
    })
  )
}

const KEY = 'bfn.mock.guideState'
const keyFor = (empty: boolean) => (empty ? KEY + '.empty' : KEY)

export function loadGuides(empty: boolean): GuideStore {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(keyFor(empty)) ?? 'null')
    if (valid(stored)) return stored
  } catch {
    // Dữ liệu hỏng hoặc không đọc được storage thì dùng mặc định.
  }
  return defaults()
}

export function saveGuides(state: GuideStore, empty: boolean) {
  try {
    localStorage.setItem(keyFor(empty), JSON.stringify(state))
  } catch {
    // Không ghi được thì thay đổi chỉ sống trong lần gọi này.
  }
}
