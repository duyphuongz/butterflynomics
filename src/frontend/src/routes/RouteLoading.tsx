import { useSiteContent } from '@/config/siteContent'

/** Hiện trong lúc tải chunk của một route lazy ở lần mở trang đầu tiên (HydrateFallback). */
export function RouteLoading() {
  const { routeLoading } = useSiteContent()
  return (
    <main aria-busy="true" className="px-ds-5 py-ds-8">
      <p className="body m-0 text-center text-ink-muted">{routeLoading}</p>
    </main>
  )
}
