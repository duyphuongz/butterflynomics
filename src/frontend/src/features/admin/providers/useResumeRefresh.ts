import { useEffect, useEffectEvent } from 'react'
import type { ProviderSummary } from '@/types/provider.types'

export function useResumeRefresh(providers: ProviderSummary[], reload: () => void) {
  const run = useEffectEvent(reload)
  const next = Math.min(
    ...providers.map((p) =>
      p.status === 'PAUSED' && p.pausedUntil ? Date.parse(p.pausedUntil) : Infinity,
    ),
  )
  useEffect(() => {
    if (!Number.isFinite(next)) return
    const timer = window.setTimeout(() => run(), Math.max(0, next - Date.now()) + 50)
    return () => window.clearTimeout(timer)
  }, [next])
}
