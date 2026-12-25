import { useState } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { Field } from './Field'
import { Review } from './Review'
import { History } from './History'
import { SaveBar } from './SaveBar'

it('nhấn nhãn tới ô nhập, trợ giúp và lỗi theo đúng ô', async () => {
  const field = (error?: string) => (
    <Field label="Giới hạn" help="Đơn vị USD" error={error}>
      {(props) => <input {...props} />}
    </Field>
  )
  const { rerender } = render(field('Số không hợp lệ'))
  const input = screen.getByRole('textbox', { name: 'Giới hạn' })
  await userEvent.click(screen.getByText('Giới hạn'))
  expect(input).toHaveFocus()
  expect(input).toHaveAccessibleDescription('Đơn vị USD Số không hợp lệ')
  expect(input).toBeInvalid()
  rerender(field())
  expect(input).toBeValid()
  expect(input).toHaveAccessibleDescription('Đơn vị USD')
})

const changes = [{ label: 'Limit', from: '10', to: '20' }]
function Edit({ errors, save }: { errors: number; save: () => void }) {
  const [count, setCount] = useState(1)
  const [open, setOpen] = useState(false)
  return (
    <>
      <SaveBar
        count={count}
        errors={errors}
        onReset={() => setCount(0)}
        onReview={() => setOpen(true)}
      />
      {open && (
        <Review
          list={changes}
          about="Apply immediately"
          notes={['Check limits']}
          onClose={() => setOpen(false)}
          onSave={save}
        />
      )}
    </>
  )
}
it('chặn xem lại khi còn lỗi, Escape trả tiêu điểm, chỉ lưu khi xác nhận', async () => {
  document.documentElement.lang = 'en'
  const save = vi.fn()
  const { rerender } = render(<Edit errors={1} save={save} />)
  const button = screen.getByRole('button', { name: 'Review and save' })
  expect(button).toBeDisabled()
  expect(screen.getByRole('status')).toHaveTextContent('1 invalid field')
  rerender(<Edit errors={0} save={save} />)
  await userEvent.click(button)
  const dialog = screen.getByRole('dialog', { name: 'Save 1 change?' })
  expect(dialog).toHaveAccessibleDescription('Apply immediately')
  expect(dialog).toHaveTextContent('Check limits')
  expect(dialog).toHaveTextContent(/Limit.*10.*20/)
  await userEvent.keyboard('{Escape}')
  await waitFor(() => expect(button).toHaveFocus())
  expect(save).not.toHaveBeenCalled()
  await userEvent.click(button)
  await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  expect(save).toHaveBeenCalledOnce()
  await userEvent.click(screen.getByRole('button', { name: 'Back to editing' }))
  await userEvent.click(screen.getByRole('button', { name: 'Discard changes' }))
  expect(screen.queryByRole('status')).toBeNull()
})

it('lịch sử chỉ cho khôi phục khi có dữ liệu trước thay đổi', async () => {
  const restore = vi.fn()
  const entry = { id: 2, title: 'Đổi giới hạn', at: '12:00', changes, before: { limit: 10 } }
  const { rerender } = render(<History version={2} list={[]} onRestore={restore} />)
  expect(screen.getByText('Chưa có thay đổi nào.')).toBeVisible()
  rerender(
    <History
      version={2}
      list={[entry, { id: 1, title: 'Tạo mới', at: '11:00' }]}
      onRestore={restore}
    />,
  )
  await userEvent.click(screen.getByRole('button', { name: /Khôi phục.*Đổi giới hạn/ }))
  expect(restore).toHaveBeenCalledWith(entry)
  expect(screen.getAllByRole('button')).toHaveLength(1)
})
