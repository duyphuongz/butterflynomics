import { act, render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider, MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import {
  getProvider,
  getProviders,
  testConnection,
  saveConfig,
} from '@/features/admin/services/adminApi'
import { adminData } from '@/mocks/admin/data'
import { loadProviders } from '@/mocks/admin/providerStore'
import { providerDetail, providerList } from '@/mocks/admin/providers'
import { ApiError } from '@/services/api/errors'
import type { ConnectionResult, ProviderId } from '@/types/provider.types'
import { AdminApi } from './AdminApi'
import { ProviderPage } from './ProviderPage'
import { stamp } from './fields'

vi.mock('@/features/admin/services/adminApi', () => ({
  getProvider: vi.fn(),
  getProviders: vi.fn(),
  testConnection: vi.fn(),
  saveConfig: vi.fn(),
}))
const data = adminData('alerts')
const read = vi.mocked(getProvider)
const list = vi.mocked(getProviders)
const test = vi.mocked(testConnection)
const detail = (id: ProviderId) => providerDetail(data, id, loadProviders(false)[id])
afterEach(() => vi.resetAllMocks())
function open(id = 'gemini') {
  render(
    <RouterProvider
      router={createMemoryRouter([{ path: '/', element: <ProviderPage id={id} /> }])}
    />,
  )
}
it('danh sách có bốn trạng thái bằng chữ, tên là liên kết ở cả hai bảng, thay đổi có giá trị cũ và mới', async () => {
  const response = providerList(data, loadProviders(false))
  response.providers[0].status = 'PAUSED'
  response.providers[1].status = 'NOT_CONFIGURED'
  response.providers[1].key = null
  list.mockResolvedValue(response)
  render(
    <MemoryRouter>
      <AdminApi />
    </MemoryRouter>,
  )
  const [apis, changes] = await screen.findAllByRole('table')
  for (const state of ['Tạm dừng tới khi bật lại', 'Chưa cấu hình', 'Đang chạy', 'Đang lỗi']) {
    expect(apis).toHaveTextContent(state)
  }
  for (const table of [apis, changes]) {
    expect(within(table).getAllByRole('link', { name: 'Gemini' })[0]).toHaveAttribute(
      'href',
      '/workspace/admin/api/gemini',
    )
  }
  expect(changes).toHaveTextContent('6144 token')
  expect(changes).toHaveTextContent('4096 token')
  expect(apis).not.toHaveTextContent('m0Ka')
})
it('danh sách trống ghi rõ chưa có thay đổi', async () => {
  list.mockResolvedValue(providerList(adminData('empty'), loadProviders(true)))
  render(
    <MemoryRouter>
      <AdminApi />
    </MemoryRouter>,
  )
  await screen.findByText('Chưa có thay đổi nào.')
  expect(screen.getAllByRole('table')).toHaveLength(1)
})
it('công bố trạng thái chờ và kết quả thử, không thử hai lần', async () => {
  const p = detail('gemini')
  read.mockResolvedValueOnce(p).mockResolvedValue({ ...p, callsToday: p.callsToday + 1 })
  let finish!: (result: ConnectionResult) => void
  test.mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve
      }),
  )
  open()
  const button = await screen.findByRole('button', { name: 'Kiểm tra kết nối' })
  expect(button).toHaveAccessibleDescription('Mỗi lần kiểm tra tốn một lượt gọi.')
  expect(screen.getByText('••••7Qx2')).toBeInTheDocument()
  expect(screen.getByRole('textbox', { name: 'Gọi tối đa mỗi ngày' })).toHaveValue('500')
  expect(screen.getByText('Model cho từng việc')).toBeInTheDocument()
  await userEvent.click(button)
  expect(screen.getByRole('status')).toHaveTextContent('Đang kiểm tra')
  expect(button).toBeDisabled()
  await userEvent.click(button)
  expect(test).toHaveBeenCalledTimes(1)
  await act(async () => finish({ ok: true, latencyMs: 412, code: null }))
  expect(screen.getByRole('status')).toHaveTextContent('412 ms')
  expect(screen.getByText('63/500')).toBeInTheDocument()
  expect(button).toBeEnabled()
})
it.each(['paused', 'not-configured'])('không thử được khi %s', async (flag) => {
  localStorage.setItem('bfn.mock.providers', flag)
  read.mockResolvedValue(detail('gemini'))
  open()
  expect(await screen.findByRole('button', { name: 'Kiểm tra kết nối' })).toBeDisabled()
  if (flag === 'paused') expect(screen.getByText(/^tới \d+\//)).toBeInTheDocument()
  else expect(screen.getByText('Chưa có khóa')).toBeInTheDocument()
})
it.each([
  ['KEY_REJECTED', 'từ chối khóa'],
  ['RATE_LIMITED', 'Gọi quá dày'],
  ['DAILY_LIMIT', '00:00 UTC'],
  ['TIMEOUT', '30 giây'],
  ['UNAVAILABLE', 'không khả dụng'],
] as const)(
  'nêu lý do %s và lần lỗi gần nhất, thử lại vẫn lỗi có thông báo',
  async (code, message) => {
    const price = detail('price')
    read.mockResolvedValue({ ...price, problem: { code, at: price.problem!.at } })
    test.mockResolvedValue({ ok: false, latencyMs: null, code })
    open('price')
    const last = await screen.findByText(/Gần nhất/)
    expect(last).toHaveTextContent(message)
    expect(last).toHaveTextContent(stamp(price.problem!.at, 'vi'))
    expect(screen.queryByText('Model cho từng việc')).toBeNull()
    expect(screen.getByText('Chưa chọn nhà cung cấp thật')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Kiểm tra kết nối' }))
    expect(screen.getByRole('status')).toHaveTextContent(message)
    expect(screen.getByRole('status')).toHaveTextContent('Gần nhất')
    expect(screen.getAllByText(/Gần nhất/)).toHaveLength(1)
  },
)
it('lỗi tải đầu, thử lại, tải lại lỗi giữ dữ liệu SEC và xử lý lỗi mạng khi kiểm tra', async () => {
  read
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce(detail('sec'))
    .mockRejectedValueOnce(new Error())
  test.mockRejectedValue(new Error())
  open('sec')
  await userEvent.click(await screen.findByText('Thử lại'))
  await screen.findByText(/Không cần khóa/)
  await userEvent.click(screen.getByRole('button', { name: 'Tải lại' }))
  await screen.findByRole('alert')
  expect(screen.getByText('214/20.000')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Kiểm tra kết nối' }))
  expect(screen.getByRole('status')).toHaveTextContent('Không kiểm tra được kết nối')
})
it('mã không có trả thông báo và lối về danh sách', async () => {
  read.mockRejectedValue(new ApiError(404, 'NOT_FOUND', ''))
  open('unknown')
  await screen.findByText('Không tìm thấy API')
  expect(screen.getByRole('link', { name: 'Cấu hình API' })).toHaveAttribute(
    'href',
    '/workspace/admin/api',
  )
  expect(screen.queryByRole('button')).toBeNull()
})

const button = (name: string) => screen.getByRole('button', { name })
const change = async (raw: string) => {
  const input = await screen.findByLabelText('Gọi tối đa mỗi ngày')
  await userEvent.clear(input)
  if (raw) await userEvent.type(input, raw)
  return input
}
it('khóa xem lại khi sai, tải lại giữ nháp và bỏ thay đổi khi về giá trị cũ', async () => {
  read.mockResolvedValue(detail('tinyfish'))
  open('tinyfish')
  const input = await change('12001')
  expect(input).toHaveAccessibleDescription('Nhập số nguyên từ 1 đến 12000.')
  expect(button('Xem lại và lưu')).toBeDisabled()
  await userEvent.click(button('Tải lại'))
  expect(input).toHaveValue('12001')
  await change('2000')
  expect(screen.queryByText('Xem lại và lưu')).toBeNull()
})
it('chặn link, Back và tải lại khi còn nháp, ở lại rồi mới xác nhận bỏ', async () => {
  read.mockResolvedValue(detail('sec'))
  const router = createMemoryRouter(
    [
      { path: '/', element: <ProviderPage id="sec" /> },
      { path: '*', element: <p>Đã rời trang</p> },
    ],
    { initialEntries: ['/old', '/'] },
  )
  render(<RouterProvider router={router} />)
  const input = await change('42')
  const warn = () => window.dispatchEvent(new Event('beforeunload', { cancelable: true }))
  expect(warn()).toBe(false)
  await userEvent.click(screen.getByRole('link', { name: 'Cấu hình API' }))
  await userEvent.click(button('Ở lại'))
  expect(input).toHaveValue('42')
  await act(() => router.navigate(-1))
  await userEvent.click(within(await screen.findByRole('dialog')).getByText('Bỏ thay đổi'))
  await screen.findByText('Đã rời trang')
  expect(warn()).toBe(true)
})
it('khôi phục hỏi khi còn nháp và phải xem lại, không tự gửi', async () => {
  read.mockResolvedValue(detail('gemini'))
  open()
  const input = await change('55')
  const restore = screen.getAllByRole('button', { name: /Khôi phục/ })[1]
  await userEvent.click(restore)
  await userEvent.keyboard('{Escape}')
  expect(input).toHaveValue('55')
  await userEvent.click(restore)
  await userEvent.click(button('Khôi phục'))
  expect(input).toHaveValue('300')
  await userEvent.click(button('Xem lại và lưu'))
  expect(screen.getByRole('dialog')).toHaveTextContent('6144 token')
  expect(saveConfig).not.toHaveBeenCalled()
})
it('409 giữ đúng ô sửa, so với bản mới, lỗi lưu cho thử lại và 422 dẫn tới ô', async () => {
  const p = detail('sec')
  const latest = structuredClone(p)
  latest.version++
  latest.config.limits.perDay = 600
  latest.config.limits.retries = 4
  read.mockResolvedValueOnce(p).mockResolvedValue(latest)
  vi.mocked(saveConfig)
    .mockRejectedValueOnce(new ApiError(409, 'CONFIG_CHANGED', ''))
    .mockRejectedValueOnce(new Error())
    .mockRejectedValueOnce(
      new ApiError(422, 'VALIDATION_FAILED', '', [
        { field: 'config.limits.perDay', message: 'Invalid' },
      ]),
    )
  open('sec')
  const input = await change('333')
  await userEvent.click(button('Xem lại và lưu'))
  await userEvent.click(button('Lưu thay đổi'))
  await userEvent.click(button('Tải bản mới'))
  expect(screen.getByRole('dialog')).toHaveTextContent('600 lượt')
  await userEvent.click(button('Lưu thay đổi'))
  expect(screen.getByRole('alert')).toHaveTextContent('Không lưu được')
  await userEvent.click(button('Lưu thay đổi'))
  expect(saveConfig).toHaveBeenLastCalledWith(
    'sec',
    2,
    expect.objectContaining({ limits: expect.objectContaining({ perDay: 333, retries: 4 }) }),
  )
  expect(input).toHaveAttribute('aria-invalid', 'true')
  expect(input).toHaveValue('333')
  await waitFor(() => expect(input).toHaveFocus())
})

it('đổi model chính trùng dự phòng bỏ dự phòng, khi đang lưu không gửi lần hai', async () => {
  const p = detail('gemini')
  read.mockResolvedValue(p)
  let finish!: (value: typeof p) => void
  vi.mocked(saveConfig).mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve
      }),
  )
  open()
  const [main, backup] = await screen.findAllByRole('combobox')
  await userEvent.click(main)
  await userEvent.click(await screen.findByRole('option', { name: 'Model vừa (minh họa)' }))
  expect(backup).toHaveTextContent('Không dùng')
  expect(screen.getByText('2 thay đổi chưa lưu')).toBeVisible()
  await userEvent.click(button('Xem lại và lưu'))
  await userEvent.click(button('Lưu thay đổi'))
  expect(button('Lưu thay đổi')).toBeDisabled()
  await userEvent.click(button('Lưu thay đổi'))
  expect(saveConfig).toHaveBeenCalledOnce()
  await act(async () =>
    finish({ ...p, version: 8, config: vi.mocked(saveConfig).mock.calls[0][2] }),
  )
  expect(screen.getByText('Đã lưu phiên bản 8.')).toBeVisible()
  expect(screen.queryByText('Xem lại và lưu')).toBeNull()
})
