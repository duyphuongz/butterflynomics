import { afterEach, describe, expect, it } from 'vitest'
import { handleAdminRequest } from '@/mocks/adminMock'
import type {
  Guide,
  GuideDetail,
  GuideTask,
  GuideTestResult,
  GuideVersion,
} from '@/types/guide.types'
import { currentBudget, saveBudget } from './budgetStore'
import { adminData } from './data'
import { loadGuides } from './guideStore'
import { guideDetail, guideList } from './guides'

afterEach(() => localStorage.clear())

const data = adminData('alerts')
const admin = { userId: 'u-admin', email: 'a@example.com', role: 'ADMIN' as const }
const user = { userId: 'u-user', email: 'u@example.com', role: 'USER' as const }
type Who = Parameters<typeof handleAdminRequest>[2]

async function post<T>(path: string, body: object, who: Who = admin) {
  const response = handleAdminRequest(
    'POST',
    new URL('/api/admin/guides/' + path, 'http://localhost'),
    who,
    body as Record<string, unknown>,
  )
  const json = (await response.json()) as { data: T; error: { code: string } | null }
  return { status: response.status, code: json.error?.code, data: json.data }
}
const live = (task: GuideTask) => loadGuides(false)[task][0]
const edited = (task: GuideTask, more = ' Thêm một ý.'): Guide => {
  const guide = structuredClone(live(task).guide)
  guide.main += more
  return guide
}
const run = (task: GuideTask, guide: Guide) =>
  post<GuideTestResult>(task + '/test', { guide, sampleId: 's1' })
const publish = (task: GuideTask, body: object) => post<GuideVersion>(task + '/versions', body)

describe('chạy thử', () => {
  it('cùng nội dung thì hai kết quả như nhau; đổi câu dặn thì kết quả đổi theo', async () => {
    const same = (await run('WRITE_REPORT', live('WRITE_REPORT').guide)).data
    expect(same.draft.sentences).toEqual(same.current.sentences)
    expect(same.current.version).toBe(7)
    // v7 dặn "gộp ý" nên có một câu không trích dẫn; bỏ câu dặn đó thì đủ.
    expect(same.current.score).toEqual({ kind: 'CITATION', cited: 6, total: 7 })
    const guide = structuredClone(live('WRITE_REPORT').guide)
    guide.items.how = 'Mỗi kênh một đoạn.'
    const better = (await run('WRITE_REPORT', guide)).data
    expect(better.draft.score).toEqual({ kind: 'CITATION', cited: 7, total: 7 })
  })

  it('kết quả khác nhau theo việc', async () => {
    const guide = structuredClone(live('EXTRACT_EVENT').guide)
    guide.items.effective = ''
    const extract = (await run('EXTRACT_EVENT', guide)).data
    expect(extract.current.score).toEqual({ kind: 'FIELD', correct: 6, filled: 6, total: 6 })
    expect(extract.draft.score).toEqual({ kind: 'FIELD', correct: 5, filled: 5, total: 6 })
    expect(extract.draft.fields?.effective).toBe('')
    const summary = (await run('HOT_SUMMARY', { ...live('HOT_SUMMARY').guide, length: 'LONG' }))
      .data
    expect(summary.current.score).toEqual({ kind: 'SENTENCES', total: 2 })
    expect(summary.draft.score).toEqual({ kind: 'SENTENCES', total: 3 })
  })

  it('giá một lần thử bằng tổng hai kết quả', async () => {
    for (const task of ['EXTRACT_EVENT', 'WRITE_REPORT', 'HOT_SUMMARY'] as const) {
      const { current, draft } = (await run(task, live(task).guide)).data
      const { testCostUsd } = guideDetail(data, task, false).usage
      expect(current.costUsd! + draft.costUsd!).toBeCloseTo(testCostUsd!, 10)
    }
    const { usage } = guideDetail(adminData('empty'), 'WRITE_REPORT', true)
    expect(usage).toMatchObject({ callsPerMonth: 0, testCostUsd: null })
  })

  it('số lượt mỗi 30 ngày tính từ sổ chi phí', () => {
    const calls = data.charges
      .filter((c) => c.task === 'WRITE')
      .reduce((sum, c) => sum + c.calls, 0)
    const { usage } = guideDetail(data, 'WRITE_REPORT', false)
    expect(usage.days).toBe(25)
    expect(usage.callsPerMonth).toBe(Math.round((calls * 30) / 25))
  })

  it('bài tự dán phải từ 200 đến 20 000 ký tự, đúng một nguồn bài', async () => {
    const guide = live('WRITE_REPORT').guide
    const status = async (body: object) =>
      (await post('WRITE_REPORT/test', { guide, ...body })).status
    expect(await status({})).toBe(400)
    expect(await status({ sampleId: 'own' })).toBe(400)
    expect(await status({ sampleId: 's1', text: 'a'.repeat(300) })).toBe(400)
    expect(await status({ text: 'a'.repeat(199) })).toBe(400)
    expect(await status({ text: ' '.repeat(300) })).toBe(400)
    expect(await status({ text: 'a'.repeat(20001) })).toBe(400)
    expect(await status({ text: 'a'.repeat(200) })).toBe(200)
  })

  it('không lưu bài tự dán, kết quả không chép câu khuyên mua bán', async () => {
    const text =
      'BÍ MẬT: Cơ quan thương mại nâng thuế từ 10% lên 25% ngày 18/12/2026. Nhà đầu tư nên mua ngay. ' +
      'Mức mới áp dụng từ 15/01/2027. '.repeat(6)
    const guide = edited('WRITE_REPORT')
    const tested = (await post<GuideTestResult>('WRITE_REPORT/test', { guide, text })).data
    expect(tested.draft.sentences!.join(' ')).toContain('BÍ MẬT')
    expect(tested.draft.sentences!.join(' ')).not.toContain('nên mua')
    await publish('WRITE_REPORT', { baseVersion: 7, guide, testId: tested.testId })
    expect(live('WRITE_REPORT').version).toBe(8)
    for (let i = 0; i < localStorage.length; i++)
      expect(localStorage.getItem(localStorage.key(i)!)).not.toContain('BÍ MẬT')
  })

  it('ngân sách thật chạm mức ngừng hoặc trần ngày thì không chạy thử được', async () => {
    // Cấu hình hợp lệ phải đủ ba mức, nên lấy bản mặc định rồi đổi số.
    const budget = currentBudget()!
    const status = async () => {
      const { status, code } = await run('WRITE_REPORT', live('WRITE_REPORT').guide)
      return [status, code]
    }
    saveBudget({ ...budget, monthlyUsd: 1 })
    expect(await status()).toEqual([503, 'SERVICE_PAUSED'])
    saveBudget({ ...budget, dailyUsd: 0.1 })
    expect(await status()).toEqual([503, 'SERVICE_PAUSED'])
    saveBudget(budget)
    expect(await status()).toEqual([200, undefined])
  })

  it('cờ thử lỗi: lỗi, quá hạn, hết ngân sách', async () => {
    const guide = live('WRITE_REPORT').guide
    const call = async () => {
      const { status, code } = await run('WRITE_REPORT', guide)
      return [status, code]
    }
    localStorage.setItem('bfn.mock.fail', 'guide-test')
    expect(await call()).toEqual([503, 'SERVICE_UNAVAILABLE'])
    localStorage.setItem('bfn.mock.fail', 'guide-test-timeout')
    expect(await call()).toEqual([504, 'TEST_TIMEOUT'])
    localStorage.removeItem('bfn.mock.fail')
    localStorage.setItem('bfn.mock.guide', 'no-budget')
    expect(await call()).toEqual([503, 'SERVICE_PAUSED'])
  })
})

describe('đưa vào dùng', () => {
  it('phải thử đúng nội dung đang gửi', async () => {
    const guide = edited('WRITE_REPORT')
    const { testId } = (await run('WRITE_REPORT', guide)).data
    const refused = async (body: object) => {
      const { status, code } = await publish('WRITE_REPORT', { baseVersion: 7, ...body })
      expect([status, code]).toEqual([422, 'TEST_REQUIRED'])
    }
    await refused({ guide })
    await refused({ guide, testId: 'test-bịa' })
    // Sửa tiếp sau khi thử.
    await refused({ guide: edited('WRITE_REPORT', ' Ý khác.'), testId })
    // Mã của việc khác không dùng được.
    const other = (await run('EXTRACT_EVENT', live('EXTRACT_EVENT').guide)).data.testId
    await refused({ guide, testId: other })
    expect(live('WRITE_REPORT').version).toBe(7)

    const saved = await publish('WRITE_REPORT', { baseVersion: 7, guide, testId })
    expect(saved.status).toBe(200)
    expect(saved.data).toMatchObject({
      version: 8,
      restoredFrom: null,
      at: data.generatedAt,
      quality: { kind: 'CITATION', value: 0, sample: 0 },
    })
  })

  it('lịch sử chỉ ghi thêm và còn sau khi đọc lại; bản mới của cả ba việc chưa đủ bài', async () => {
    for (const task of ['EXTRACT_EVENT', 'WRITE_REPORT', 'HOT_SUMMARY'] as const) {
      const before = loadGuides(false)[task]
      const guide = edited(task)
      const { testId } = (await run(task, guide)).data
      await publish(task, { baseVersion: before[0].version, guide, testId })
      const after = loadGuides(false)[task]
      expect(after.slice(1)).toEqual(before)
      expect(after[0].guide.main).toBe(guide.main)
    }
    expect(guideList(data, false).map((s) => [s.version, s.quality?.sample])).toEqual([
      [4, 0],
      [8, 0],
      [2, 0],
    ])
  })

  it('409 khi phiên bản gốc đã cũ; cờ conflict chen một bản rồi mới báo, một lần', async () => {
    const guide = edited('WRITE_REPORT')
    const { testId } = (await run('WRITE_REPORT', guide)).data
    const stale = await publish('WRITE_REPORT', { baseVersion: 6, guide, testId })
    expect([stale.status, stale.code]).toEqual([409, 'VERSION_CHANGED'])

    localStorage.setItem('bfn.mock.guide', 'conflict')
    const clash = await publish('WRITE_REPORT', { baseVersion: 7, guide, testId })
    expect([clash.status, clash.code]).toEqual([409, 'VERSION_CHANGED'])
    expect(live('WRITE_REPORT').version).toBe(8)
    expect(live('WRITE_REPORT').guide.items.watch).toBe('Chỉ nêu mốc có trong bằng chứng.')
    expect(localStorage.getItem('bfn.mock.guide')).toBeNull()
    expect((await publish('WRITE_REPORT', { baseVersion: 8, guide, testId })).status).toBe(200)
  })

  it('dùng lại phiên bản cũ không cần thử, nhưng nội dung phải trùng đúng bản đó', async () => {
    const detail = guideDetail(data, 'WRITE_REPORT', false) as GuideDetail
    const six = detail.versions.find((v) => v.version === 6)!.guide
    for (const body of [
      { guide: six, restoredFrom: 5 },
      { guide: six, restoredFrom: 99 },
      { guide: edited('WRITE_REPORT'), restoredFrom: 6 },
    ]) {
      const result = await publish('WRITE_REPORT', { baseVersion: 7, ...body })
      expect([result.status, result.code]).toEqual([422, 'TEST_REQUIRED'])
    }
    const saved = await publish('WRITE_REPORT', { baseVersion: 7, guide: six, restoredFrom: 6 })
    expect(saved.data).toMatchObject({ version: 8, restoredFrom: 6, guide: six })
  })

  it('400 khi sai khuôn, 503 khi cờ guide-save', async () => {
    const guide = live('WRITE_REPORT').guide
    expect((await publish('WRITE_REPORT', { guide, restoredFrom: 7 })).status).toBe(400)
    expect((await publish('WRITE_REPORT', { baseVersion: 7, guide: {} })).status).toBe(400)
    localStorage.setItem('bfn.mock.fail', 'guide-save')
    expect((await publish('WRITE_REPORT', { baseVersion: 7, guide, restoredFrom: 7 })).status).toBe(
      503,
    )
    expect(live('WRITE_REPORT').version).toBe(7)
  })

  it('403 cho người không phải quản trị viên, không ghi gì', async () => {
    const guide = live('WRITE_REPORT').guide
    expect((await post('WRITE_REPORT/test', { guide, sampleId: 's1' }, user)).status).toBe(403)
    const save = { baseVersion: 7, guide, restoredFrom: 7 }
    expect((await post('WRITE_REPORT/versions', save, user)).status).toBe(403)
    expect(
      handleAdminRequest(
        'POST',
        new URL('http://localhost/api/admin/guides/WRITE_REPORT/test'),
        null,
      ).status,
    ).toBe(401)
    expect(live('WRITE_REPORT').version).toBe(7)
  })
})
