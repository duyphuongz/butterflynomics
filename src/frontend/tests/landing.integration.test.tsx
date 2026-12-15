import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '@/App'
import { LIMIT_STATEMENT } from '@/config/siteContent'
import { bootstrapSession } from '@/features/auth'
import { hero } from '@/features/landing/content'
import { initializeLanguage } from '@/hooks/useLanguage'
import { routes } from '@/routes/AppRoutes'
import CustomerLogos from '@/sections/customer-logos/App'

// Không có refresh token trong storage → phiên là anonymous, không gọi mạng.
beforeEach(async () => {
  await bootstrapSession()
})

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return render(<RouterProvider router={router} />)
}

describe('Trang chủ', () => {
  it('cho phép khách đổi sáng/tối ở đầu trang, độc lập với chế độ dễ phân biệt màu', async () => {
    localStorage.setItem('theme', 'light')
    const user = userEvent.setup()
    const { unmount } = render(<App />)
    try {
      document.documentElement.dataset.theme = 'light-cb'
      await user.click(screen.getByRole('button', { name: 'Chuyển sang chế độ tối' }))
      expect(document.documentElement).toHaveClass('dark')
      expect(document.documentElement).toHaveAttribute('data-theme', 'light-cb')
      expect(localStorage.getItem('theme')).toBe('dark')
      const sun = screen.getByRole('button', { name: 'Chuyển sang chế độ sáng' })
      expect(sun).toHaveFocus()
      await user.keyboard('{Enter}')
      expect(document.documentElement).toHaveClass('light')
      expect(localStorage.getItem('theme')).toBe('light')
      expect(document.documentElement).toHaveAttribute('data-theme', 'light-cb')
    } finally {
      unmount()
      document.documentElement.classList.remove('light', 'dark')
    }
  })

  it('đổi hai chiều từ chân trang, giữ bảng đang mở, focus, lựa chọn và nhãn trợ năng', async () => {
    const user = userEvent.setup()
    const { container } = renderAt('/')
    const footer = within(screen.getByRole('contentinfo'))
    expect(footer.queryByRole('button', { name: 'Dễ phân biệt màu' })).toBeNull()
    expect(footer.getByRole('group', { name: 'Ngôn ngữ' })).toBeInTheDocument()
    const viButton = footer.getByRole('button', { name: 'Tiếng Việt', pressed: true })
    const enButton = footer.getByRole('button', { name: 'English', pressed: false })
    await user.click(screen.getByRole('button', { name: 'Xem bảng phân tích' }))
    enButton.focus()
    await user.keyboard('{Enter}')
    expect(enButton).toHaveFocus()
    expect(enButton).toHaveAttribute('aria-pressed', 'true')
    expect(viButton).toHaveAttribute('aria-pressed', 'false')
    expect(document.documentElement.lang).toBe('en')
    expect(localStorage.getItem('bfn.language')).toBe('en')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('One economic event.')
    expect(footer.getByRole('group', { name: 'Language' })).toBeInTheDocument()
    expect(container.querySelector('#report-table')).toHaveTextContent('Chip Foundry C')
    await user.click(screen.getByRole('button', { name: 'Open evidence [1]' }))
    expect(container.querySelector('.bn-evidence')).toHaveTextContent(/illustrative/i)
    await user.click(viButton)
    expect(viButton).toHaveAttribute('aria-pressed', 'true')
    expect(document.documentElement.lang).toBe('vi')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(hero.title)
    expect(localStorage.getItem('bfn.language')).toBe('vi')
    expect(container.querySelectorAll('#report-table tbody tr')).toHaveLength(4)
  })

  it('khôi phục tiếng Anh ở liên kết trực tiếp và khi chuyển trang', async () => {
    localStorage.setItem('bfn.language', 'en')
    initializeLanguage()
    renderAt('/khong-co')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Page not found')
    await userEvent.click(screen.getByRole('link', { name: 'Back to home' }))
    await userEvent.click(screen.getByRole('link', { name: 'Sign in' }))
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sign in')
    await userEvent.click(screen.getByRole('link', { name: 'Sign up' }))
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sign up')
  })

  it('giữ lựa chọn trong tài liệu nếu trình duyệt chặn lưu trữ', async () => {
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    try {
      renderAt('/')
      await userEvent.click(screen.getByRole('button', { name: 'English' }))
      expect(screen.getByRole('button', { name: 'English', pressed: true })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Product' })).toBeInTheDocument()
    } finally {
      write.mockRestore()
    }
  })

  it('render đủ TopBar, các section và footer', () => {
    const { container } = renderAt('/')
    expect(container.querySelector('header.site-header')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(hero.title)
    for (const id of ['cach-hoat-dong', 'bao-cao', 'nguyen-tac', 'pham-vi', 'bat-dau']) {
      expect(container.querySelector(`#${id}`)).toBeInTheDocument()
    }
    expect(container.querySelector('footer')).toHaveTextContent(LIMIT_STATEMENT)
    expect(container.querySelector('.scenario')).toHaveTextContent('Ví dụ minh họa')
  })

  it('hiển thị chín phần theo thứ tự và mọi liên kết nội trang có đích', () => {
    const { container } = renderAt('/')
    expect(
      Array.from(container.querySelectorAll('.landing-page [class$="-root"]'), (e) => e.className),
    ).toEqual([
      'header-navigation-root',
      'digital-assets-hero-root',
      'customer-logos-root',
      'programmable-money-use-cases-root',
      'platform-statistics-root',
      'customer-case-studies-root',
      'developer-and-enterprise-root',
      'get-started-call-to-action-root',
      'footer-root',
    ])
    expect(screen.getAllByRole('main')).toHaveLength(1)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    for (const link of container.querySelectorAll('a[href^="#"]'))
      expect(container.querySelector(link.getAttribute('href')!)).toBeInTheDocument()
    expect(container.querySelector('[href*="privy.io"],[src^="http"]')).toBeNull()
  })
  it('mở menu bằng bàn phím, trả focus khi đóng', async () => {
    renderAt('/')
    const button = screen.getByRole('button', { name: 'Sản phẩm' })
    button.focus()
    await userEvent.keyboard('{Enter}{Tab}')
    expect(button).toHaveAttribute('aria-expanded', 'true')
    await userEvent.keyboard('{Escape}')
    expect(button).toHaveFocus()
    expect(button).toHaveAttribute('aria-expanded', 'false')
  })
  it('đổi minh họa khi chuyển mục bằng phím', async () => {
    const { container } = renderAt('/')
    const first = screen.getByRole('button', { name: 'Đọc sự kiện' })
    const image = container.querySelector('.illustration img')?.getAttribute('src')
    first.focus()
    await userEvent.keyboard('{ArrowUp}')
    expect(screen.getByRole('button', { name: 'Kiểm tra lại' })).toHaveFocus()
    expect(container.querySelector('.illustration img')?.getAttribute('src')).not.toBe(image)
    await userEvent.keyboard('{Home}')
    expect(first).toHaveFocus()
    expect(first).toHaveAttribute('aria-expanded', 'true')
  })
  it.each([false, true])(
    'dải ngành tự chạy sang trái và lặp khi giảm chuyển động = %s',
    (reduced) => {
      const media = window.matchMedia('(prefers-reduced-motion: reduce)')
      const match = vi.spyOn(window, 'matchMedia').mockReturnValue({ ...media, matches: reduced })
      const raf = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1)
      const rect = vi
        .spyOn(HTMLUListElement.prototype, 'getBoundingClientRect')
        .mockReturnValue(new DOMRect(0, 0, 222, 56))
      try {
        const { container, unmount } = render(<CustomerLogos />)
        const track = container.querySelector<HTMLElement>('.ticker-track')!
        const tick = (time: number) => raf.mock.lastCall![0](time)
        tick(0)
        expect(track.style.transform).toContain('-221px')
        tick(100)
        expect(track.style.transform).toContain(reduced ? '-1px' : '-4px')
        expect(screen.getAllByRole('list')).toHaveLength(1)
        const ticker = screen.getByRole('group')
        ticker.focus()
        raf.mockClear()
        ticker.blur()
        expect(raf).toHaveBeenCalledOnce()
        unmount()
      } finally {
        rect.mockRestore()
        raf.mockRestore()
        match.mockRestore()
      }
    },
  )

  it('dừng dải ngành khi rời trang', () => {
    const cancel = vi.spyOn(window, 'cancelAnimationFrame')
    const { unmount } = renderAt('/')
    cancel.mockClear()
    unmount()
    expect(cancel).toHaveBeenCalled()
    cancel.mockRestore()
  })

  it('mọi hàng bảng có mã trích dẫn và mọi Badge có glyph', async () => {
    const { container } = renderAt('/')
    await userEvent.click(screen.getByRole('button', { name: 'Xem bảng phân tích' }))
    const rows = container.querySelectorAll('#bao-cao tbody tr')
    expect(rows).toHaveLength(4)
    rows.forEach((r) => expect(r.querySelector('.bn-cite')).toBeInTheDocument())
    container.querySelectorAll('.bn-badge:not(.bn-badge--caution)').forEach((b) => {
      expect(b.textContent).toMatch(/^[▲▼●◆?]/)
    })
  })

  it('TopBar có Đăng nhập rồi Đăng ký ở bên phải, không còn Dùng thử', () => {
    const { container } = renderAt('/')
    const end = container.querySelector('.site-header .actions') as HTMLElement
    const links = within(end).getAllByRole('link')
    expect(links.map((l) => l.textContent)).toEqual(['Đăng nhập', 'Đăng ký'])
    expect(links.map((l) => l.getAttribute('href'))).toEqual(['/dang-nhap', '/dang-ky'])
    expect(within(end).queryByText('Dùng thử')).not.toBeInTheDocument()
  })

  it('trang đăng ký có logo về trang chủ, không có TopBar', () => {
    const { container } = renderAt('/dang-ky')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Đăng ký')
    expect(container.querySelector('header.site-header')).not.toBeInTheDocument()
    expect(container.querySelectorAll('[data-slot="button"][data-variant="default"]')).toHaveLength(
      1,
    )
    expect(screen.getByRole('link', { name: 'Butterflynomics, về trang chủ' })).toHaveAttribute(
      'href',
      '/',
    )
  })

  it('chuyển qua lại giữa đăng nhập và đăng ký', async () => {
    renderAt('/dang-nhap')
    expect(screen.getByText('Chưa có tài khoản?')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Đăng ký' }))
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Đăng ký')
    expect(screen.getByText('Đã có tài khoản?')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Đăng nhập' }))
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Đăng nhập')
  })

  it('TopBar có nút Đăng nhập dẫn tới trang đăng nhập', async () => {
    const { container } = renderAt('/')
    const link = within(container.querySelector('header.site-header') as HTMLElement).getByRole(
      'link',
      { name: 'Đăng nhập' },
    )
    await userEvent.click(link)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Đăng nhập')
    expect(container.querySelectorAll('[data-slot="button"][data-variant="default"]')).toHaveLength(
      1,
    )
    expect(container.querySelector('header.site-header')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Butterflynomics, về trang chủ' })).toHaveAttribute(
      'href',
      '/',
    )
  })

  it('đã đăng nhập: TopBar hiện nút Không gian làm việc thay cho Đăng nhập', async () => {
    localStorage.setItem('bfn.refreshToken', 'r')
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) =>
        Promise.resolve(
          new Response(
            JSON.stringify(
              url === '/api/me'
                ? { userId: 'u1', email: 'a@b.c' }
                : {
                    success: true,
                    statusCode: 200,
                    error: null,
                    data: {
                      accessToken: 'a',
                      tokenType: 'Bearer',
                      expiresIn: 1800,
                      refreshToken: 'r2',
                      refreshExpiresIn: 1,
                    },
                  },
            ),
            { status: 200 },
          ),
        ),
      ),
    )
    await bootstrapSession()
    vi.unstubAllGlobals()

    const { container } = renderAt('/')
    const end = container.querySelector('.site-header .actions') as HTMLElement
    const links = within(end).getAllByRole('link')
    expect(links.map((l) => l.textContent)).toEqual(['Không gian làm việc'])
    expect(links[0]).toHaveAttribute('href', '/khong-gian')
    expect(screen.getAllByRole('link', { name: 'Không gian làm việc' })).toHaveLength(3)
    expect(container.querySelector('a[href="/dang-ky"]')).toBeNull()
  })

  it('404 cho đường dẫn lạ', () => {
    renderAt('/khong-co')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Không tìm thấy trang này')
  })
})

describe('Citation trong bảng mẫu', () => {
  it('mở và đóng bằng bàn phím, focus quay về mã', async () => {
    const { container } = renderAt('/')
    await userEvent.click(screen.getByRole('button', { name: 'Xem bảng phân tích' }))
    const cite = container.querySelector('#bao-cao .bn-cite') as HTMLButtonElement
    cite.focus()
    await userEvent.keyboard('{Enter}')
    expect(cite).toHaveAttribute('aria-expanded', 'true')
    expect(container.querySelector('.bn-evidence')).toHaveTextContent('minh họa')
    await userEvent.keyboard('{Escape}')
    expect(cite).toHaveAttribute('aria-expanded', 'false')
    expect(container.querySelector('.bn-evidence')).not.toBeInTheDocument()
    expect(cite).toHaveFocus()
  })

  it('click ra ngoài đóng hộp', async () => {
    const { container } = renderAt('/')
    await userEvent.click(screen.getByRole('button', { name: 'Xem bảng phân tích' }))
    const cite = container.querySelector('#bao-cao .bn-cite') as HTMLButtonElement
    await userEvent.click(cite)
    expect(container.querySelector('.bn-evidence')).toBeInTheDocument()
    await userEvent.click(document.body)
    expect(container.querySelector('.bn-evidence')).not.toBeInTheDocument()
  })
})

describe('Term', () => {
  it('mở khi focus, đóng bằng Esc', async () => {
    const { container } = renderAt('/')
    await userEvent.click(screen.getByRole('button', { name: 'Xem bảng phân tích' }))
    const term = container.querySelector('.bn-term') as HTMLElement
    const pop = document.getElementById(term.getAttribute('aria-describedby')!)!
    expect(term).toHaveAttribute('tabindex', '0')
    expect(pop).not.toBeVisible()
    act(() => term.focus())
    expect(pop).toBeVisible()
    await userEvent.keyboard('{Escape}')
    expect(pop).not.toBeVisible()
  })
})
