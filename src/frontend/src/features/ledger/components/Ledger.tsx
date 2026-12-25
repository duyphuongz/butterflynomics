import { Title } from '@/components/common/PageHeader'
import { useSiteContent } from '@/config/siteContent'
import { useLedgerContent } from '@/features/ledger/content'
import { PublicFrame } from '@/features/workspace/components/shell/PublicFrame'
import { LedgerList } from './LedgerList'
import { LedgerSummaryPanel } from './LedgerSummaryPanel'

function LedgerContent() {
  const t = useLedgerContent()
  const site = useSiteContent()
  return (
    <>
      {__MOCK_API__ && (
        <p role="note" className="text-xs text-ink-muted">
          {site.SAMPLE_LABEL}
        </p>
      )}
      <Title title={t.title} note={t.intro} />
      <LedgerSummaryPanel />
      <LedgerList />
      <p className="text-xs leading-relaxed text-ink-muted">{site.LIMIT_STATEMENT}</p>
    </>
  )
}

export function Ledger() {
  return (
    <PublicFrame>
      <LedgerContent />
    </PublicFrame>
  )
}
