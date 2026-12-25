import { expect, it } from 'vitest'
import type { Exposure } from '@/types/analysis.types'
import { readChoice, readMagnitude } from './choice'
import { formatScore, rankRows } from './rankRows'

const row = (id: string, score: number): Exposure => ({
  id,
  kind: 'COMPANY',
  name: id,
  ticker: null,
  score,
  channel: 'COST',
  explanation: { text: '', citationIds: [] },
  path: [],
})
const rows = [row('a', 1), row('b', 0.6), row('c', 0.4), row('d', 0.2)]
const view = (scores: Record<string, number> | null) =>
  rankRows(rows, scores && new Map(Object.entries(scores))).map((item) => [
    item.row.id,
    item.rank,
    item.change,
  ])

it('chưa chỉnh thì giữ bản gốc', () => {
  expect(view(null)).toEqual([
    ['a', 1, 0],
    ['b', 2, 0],
    ['c', 3, 0],
    ['d', 4, 0],
  ])
})

it('xếp theo điểm mới, ghi số hạng tăng giảm', () => {
  expect(view({ a: 0.1, b: 0.6, c: 0.9, d: 0.2 })).toEqual([
    ['c', 1, 2],
    ['b', 2, 0],
    ['d', 3, 1],
    ['a', 4, -3],
  ])
})

it('bằng điểm giữ thứ tự gốc, kể cả khi chênh do cộng số lẻ', () => {
  expect(view({ a: 0.5, b: 0.5, c: 0.3, d: 0.1 + 0.2 }).map(([id]) => id)).toEqual([
    'a',
    'b',
    'c',
    'd',
  ])
})

it('điểm 0 xuống cuối và không xếp hạng', () => {
  expect(view({ a: 0, b: 0.6, c: 0, d: 0.2 })).toEqual([
    ['b', 1, 1],
    ['d', 2, 2],
    ['a', null, null],
    ['c', null, null],
  ])
})

it('điểm rất nhỏ không viết thành 0.00', () => {
  expect([formatScore(0), formatScore(0.0048), formatScore(2.4)]).toEqual(['0.00', '<0.01', '2.40'])
})

it('ô mức độ: trống, chữ, ngoài khoảng và số hợp lệ', () => {
  const range = { min: 0, max: 100 }
  expect(readMagnitude('  ', range)).toEqual({ error: 'empty' })
  expect(readMagnitude('25%', range)).toEqual({ error: 'notNumber' })
  expect(readMagnitude('1e3', range)).toEqual({ error: 'notNumber' })
  expect(readMagnitude('101', range)).toEqual({ error: 'range' })
  expect(readMagnitude('-1', range)).toEqual({ error: 'range' })
  expect(readMagnitude('12,5', range)).toEqual({ value: 12.5 })
})

it('gõ lại đúng giá trị gốc thì không tính là đã chỉnh', () => {
  const options = {
    magnitude: { base: 25, min: 0, max: 100, step: 1, unit: 'PERCENT' as const },
    targets: [{ id: 't1', name: 'T' }],
    industries: [],
  }
  const choice = { text: '25.0', level: 25, targets: ['t1'], exempt: [] }
  expect(readChoice(choice, options)).toEqual({ adjusted: false, request: null })
})
