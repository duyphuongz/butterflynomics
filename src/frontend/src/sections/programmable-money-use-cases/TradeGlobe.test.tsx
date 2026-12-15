import { act, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import TradeGlobe from './TradeGlobe'

const draw = vi.hoisted(() => vi.fn())
vi.mock('./globe', () => ({ createScene: () => draw }))

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  draw.mockClear()
})

describe('Địa cầu trong thẻ Thuế nhập khẩu', () => {
  it('dùng ảnh tĩnh nếu trình duyệt thiếu IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    const { container } = render(<TradeGlobe />)
    expect(container.querySelector('picture img')).toHaveAttribute('alt', '')
    expect(container.querySelector('canvas')).toBeNull()
  })

  it('chỉ chuyển động trong màn hình và tiếp tục từ đúng góc sau khi cuộn trở lại', async () => {
    vi.useFakeTimers()
    let show: (isIntersecting: boolean) => void
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
          show = (isIntersecting) => callback([{ isIntersecting }])
        }
        observe() {}
        disconnect() {}
      },
    )
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private update: () => void) {}
        observe() {
          this.update()
        }
        disconnect() {}
      },
    )
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      {} as CanvasRenderingContext2D,
    )
    const { unmount } = render(<TradeGlobe />)
    vi.advanceTimersByTime(64)
    expect(draw).not.toHaveBeenCalled()
    await act(async () => {
      show(true)
      await vi.dynamicImportSettled()
    })
    vi.advanceTimersByTime(64)
    const elapsed = draw.mock.lastCall?.[0]
    expect(elapsed).toBeGreaterThan(0)
    show!(false)
    draw.mockClear()
    vi.advanceTimersByTime(2000)
    expect(draw).not.toHaveBeenCalled()
    show!(true)
    vi.advanceTimersByTime(16)
    expect(draw).toHaveBeenCalledWith(elapsed)
    unmount()
    draw.mockClear()
    vi.advanceTimersByTime(64)
    expect(draw).not.toHaveBeenCalled()
  })
})
