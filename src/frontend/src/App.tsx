import { ThemeProvider } from 'next-themes'
import { RouterProvider } from 'react-router-dom'
import { router } from '@/routes/AppRoutes'

export function App() {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      enableColorScheme={false}
      // Ứng dụng Vite chỉ render phía client. Không chạy script SSR của next-themes.
      scriptProps={{ type: 'application/json' }}
    >
      <RouterProvider router={router} />
    </ThemeProvider>
  )
}
