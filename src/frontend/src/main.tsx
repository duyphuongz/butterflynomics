import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/globals.css'
import { App } from '@/App'
import { bootstrapSession } from '@/features/auth'
import { initializeLanguage } from '@/hooks/useLanguage'

async function start() {
  initializeLanguage()
  // Nút chọn bảng màu cũ đã bỏ. Sáng/tối vẫn do next-themes quản lý.
  document.documentElement.dataset.theme = 'light'

  // Chế độ mock (pnpm dev:mock): cài backend giả TRƯỚC khi gọi API đầu tiên.
  // Import động nên bản build thật (__MOCK_API__ = false) không chứa code mock.
  if (__MOCK_API__) {
    const { installMockApi } = await import('@/mocks/mockApi')
    installMockApi()
  }

  // Đăng nhập im lặng: gọi một lần, ngoài React (StrictMode chạy effect hai lần).
  // Không await: render ngay, trong lúc chờ phiên ở trạng thái 'unknown'.
  void bootstrapSession()

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

void start()
