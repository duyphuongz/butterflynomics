import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { searchAdminNodes } from '@/features/admin/services/adminApi'
import type { AdminNodeMatch } from '@/types/admin.types'
import { NodeSearch } from './NodeSearch'

vi.mock('@/features/admin/services/adminApi', () => ({ searchAdminNodes: vi.fn() }))
const search = vi.mocked(searchAdminNodes)
const rows: AdminNodeMatch[] = [
  { id: 'my', name: 'Mỹ', kind: 'COUNTRY' },
  { id: 'chau-au', name: 'Châu Âu', kind: 'COUNTRY' },
]
function Path() {
  return <output>{useLocation().pathname}</output>
}
function setup() {
  vi.useFakeTimers()
  render(
    <MemoryRouter>
      <NodeSearch />
      <Path />
    </MemoryRouter>,
  )
  const input = screen.getByRole('combobox')
  const type = (value: string) => fireEvent.change(input, { target: { value } })
  const key = (key: string) => fireEvent.keyDown(input, { key })
  const wait = (ms = 250) => act(() => vi.advanceTimersByTimeAsync(ms))
  return { input, type, key, wait }
}
afterEach(() => {
  search.mockReset()
  vi.useRealTimers()
})

it('đợi ngừng gõ, bỏ phản hồi cũ về muộn kể cả khi đang chọn bằng bàn phím', async () => {
  let finish!: (items: AdminNodeMatch[]) => void
  const slow = new Promise<AdminNodeMatch[]>((resolve) => {
    finish = resolve
  })
  search.mockReturnValueOnce(slow).mockResolvedValueOnce(rows)
  const { input, type, key, wait } = setup()
  type('c')
  await wait(200)
  type('co')
  await wait()
  expect(search).toHaveBeenCalledTimes(1)
  expect(search).toHaveBeenCalledWith('co')
  type('a')
  expect(screen.getByText('Đang tìm…')).toBeInTheDocument()
  await wait()
  key('ArrowDown')
  expect(input).toHaveAttribute(
    'aria-activedescendant',
    screen.getByRole('option', { selected: true }).id,
  )
  key('ArrowUp')
  await act(async () => finish([]))
  expect(screen.getByRole('option', { selected: true })).toHaveTextContent('Châu Âu')
  key('Enter')
  expect(screen.getByText('/workspace/admin/graph/chau-au')).toBeInTheDocument()
  expect(input).toHaveValue('')
  expect(screen.queryByRole('listbox')).toBeNull()
})

it('thoát bằng Escape hoặc bấm ngoài, tìm rỗng, lỗi và chọn bằng chuột', async () => {
  search.mockResolvedValueOnce([]).mockRejectedValueOnce(new Error()).mockResolvedValue(rows)
  const { input, type, key, wait } = setup()
  type('xyz')
  await wait()
  expect(screen.getByText('Không tìm thấy.')).toBeInTheDocument()
  key('Escape')
  expect(input).toHaveAttribute('aria-expanded', 'false')
  type('x')
  await wait()
  expect(screen.getByText(/Không tải được kết quả/)).toBeInTheDocument()
  fireEvent.pointerDown(document.body)
  expect(screen.queryByRole('listbox')).toBeNull()
  type('my')
  await wait()
  fireEvent.click(screen.getByText('Mỹ'))
  expect(screen.getByText('/workspace/admin/graph/my')).toBeInTheDocument()
  expect(input).toHaveValue('')
})
