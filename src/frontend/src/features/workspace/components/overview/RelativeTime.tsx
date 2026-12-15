import { useLanguage } from '@/hooks/useLanguage'
import { relativeTime } from '@/utils/workspaceTime'

export function RelativeTime({ iso }: { iso: string }) {
  const language = useLanguage()
  return (
    <time
      dateTime={iso}
      title={new Date(iso).toLocaleString(language)}
      className="whitespace-nowrap tabular-nums"
    >
      {relativeTime(iso, language)}
    </time>
  )
}
