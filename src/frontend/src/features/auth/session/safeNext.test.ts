import { describe, expect, it } from 'vitest'
import { safeNext } from './safeNext'

describe('safeNext', () => {
  it('nhận đường dẫn nội bộ', () => {
    expect(safeNext('/workspace')).toBe('/workspace')
    expect(safeNext('/workspace?tab=1')).toBe('/workspace?tab=1')
  })

  it.each([
    null,
    '',
    'workspace',
    'https://trang-la.com',
    '//trang-la.com',
    '/\\trang-la.com',
    '/\t/trang-la.com',
  ])('từ chối %j', (value) => {
    expect(safeNext(value)).toBeNull()
  })
})
