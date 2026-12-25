import { expect, it } from 'vitest'
import { adminContent } from '@/features/admin/content'
import { costsContent } from '@/features/admin/costsContent'
import { guideContent } from '@/features/admin/guide/content'
import { pricesContent } from '@/features/admin/prices/content'
import * as budget from '@/features/admin/budget/content'
import * as providers from '@/features/admin/providers/content'

function compare(vi: unknown, en: unknown, path: string) {
  if (typeof en === 'string') {
    expect(en.normalize('NFD'), path).not.toMatch(/[\u0300-\u036f]/u)
    expect(en, path).not.toMatch(
      /[\u0102\u0103\u0110\u0111\u0128\u0129\u0168\u0169\u01a0\u01a1\u01af\u01b0\u1ea0-\u1ef9]/u,
    )
  }
  if (vi && en && typeof vi === 'object' && typeof en === 'object') {
    expect(Object.keys(en).sort(), path).toEqual(Object.keys(vi).sort())
    for (const key of Object.keys(vi)) {
      compare(
        (vi as Record<string, unknown>)[key],
        (en as Record<string, unknown>)[key],
        `${path}.${key}`,
      )
    }
  }
}

it('giữ cùng khóa bản dịch và không có dấu tiếng Việt trong chuỗi tiếng Anh', () => {
  for (const [name, copy] of Object.entries({
    adminContent,
    costsContent,
    guideContent,
    pricesContent,
    budget,
    providers,
  })) {
    compare(copy.vi, copy.en, name)
  }
})
