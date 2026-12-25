import { describe, expect, it } from 'vitest'
import { notificationPath } from './notificationPath'

describe('notification targets', () => {
  it('maps known targets without treating them as URLs', () => {
    expect(notificationPath({ page: 'ANALYSIS', id: 'a/b' })).toBe('/workspace/analyses/a%2Fb')
    expect(notificationPath({ page: 'LIVE', id: 'a b' })).toBe('/admin/live?run=a+b')
    expect(notificationPath({ page: 'PROVIDER', id: 'gemini' })).toBe('/admin/api/gemini')
    expect(notificationPath({ page: 'SYSTEM' })).toBe('/admin')
    expect(notificationPath({ page: 'COST' })).toBe('/admin/costs')
    expect(notificationPath({ page: 'BILLING' })).toBe('/workspace/billing')
    expect(notificationPath(null)).toBeNull()
  })
})
