import { describe, expect, it } from 'vitest'
import { safeNext } from './safeNext'

describe('safeNext', () => {
  it('nhận đường dẫn nội bộ', () => {
    expect(safeNext('/khong-gian')).toBe('/khong-gian')
    expect(safeNext('/khong-gian?tab=1')).toBe('/khong-gian?tab=1')
  })

  it.each([
    null,
    '',
    'khong-gian',
    'https://trang-la.com',
    '//trang-la.com',
    '/\\trang-la.com',
    '/\t/trang-la.com',
  ])('từ chối %j', (value) => {
    expect(safeNext(value)).toBeNull()
  })
})
