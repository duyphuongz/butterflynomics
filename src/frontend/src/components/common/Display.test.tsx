import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { expect, it } from 'vitest'
import { Title, Back, More } from './PageHeader'
import { Panel } from './Panel'
import { Grid } from './Grid'
import { Stats, ShareBars } from './Metrics'
import { Bad, Chip, None } from './Feedback'

function Pages() {
  const { pathname, search } = useLocation()
  return (
    <div className="workspace-scroll">
      <Title title={pathname} note={search} />
      <Panel title="Danh sách" note="Ghi chú" action={<More to="/detail">Xem thêm</More>}>
        <Back to="/list?filter=failed">Quay lại</Back>
      </Panel>
    </div>
  )
}

it('đổi trang cuộn lên đầu, tập trung h1 và quay lại đúng bộ lọc', async () => {
  render(
    <MemoryRouter>
      <Pages />
    </MemoryRouter>,
  )
  const heading = screen.getByRole('heading', { level: 1 })
  const scroller = heading.closest('.workspace-scroll')!
  scroller.scrollTop = 200
  expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Danh sách')
  await userEvent.click(screen.getByRole('link', { name: 'Xem thêm' }))
  expect(heading).toHaveTextContent('/detail')
  expect(heading).toHaveFocus()
  expect(scroller.scrollTop).toBe(0)
  await userEvent.click(screen.getByRole('link', { name: 'Quay lại' }))
  expect(heading).toHaveTextContent('/list')
  expect(screen.getByText('?filter=failed')).toBeVisible()
})

it('bảng có tên, tiêu đề cột, thông tin phụ tự gộp hoặc rút gọn và hàng chi tiết', () => {
  render(
    <Grid
      caption="Phân tích"
      cols={[{ head: 'Mã' }, { head: 'Nguồn', minor: true }, { head: 'Lỗi', end: true }]}
      rows={[
        { key: 'a', cells: [<Chip>A</Chip>, 'Web', <Bad>Lỗi tải</Bad>], detail: 'Mất kết nối' },
        { key: 'b', cells: ['B', 'Báo', 0], sub: 'Bài báo' },
      ]}
    />,
  )
  const table = within(screen.getByRole('table', { name: 'Phân tích' }))
  for (const th of table.getAllByRole('columnheader')) expect(th).toHaveAttribute('scope', 'col')
  expect(table.getByText('A').closest('td')).toHaveTextContent('Nguồn: Web')
  expect(table.getByText('Bài báo').closest('td')).toHaveTextContent('B')
  expect(table.getByText('Mất kết nối')).toHaveAttribute('colspan', '3')
  expect(table.getByText('Lỗi tải')).toBeVisible()
})

it('số liệu và thanh tỉ lệ có nội dung chữ, giữ số 0 và dịch trạng thái trống', () => {
  document.documentElement.lang = 'en'
  render(
    <>
      <Stats rows={[{ label: 'Errors', value: 0, note: 'Today' }]} />
      <ShareBars label="Share" rows={[{ label: 'A', text: '25%', value: 25, note: 'First' }]} />
      <None />
    </>,
  )
  expect(screen.getByText('Errors').closest('li')).toHaveTextContent('Today0')
  expect(screen.getByRole('list', { name: 'Share' })).toHaveTextContent('25%')
  expect(screen.getByText('No data yet')).toBeVisible()
})
