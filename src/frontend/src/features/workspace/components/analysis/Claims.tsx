import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Term } from '@/components/common/WorkspaceTerm'
import { useAnalysisContent } from '@/features/workspace/content'
import type { Claim } from '@/types/analysis.types'

export type References = {
  numbers: Map<string, number>
  selected?: number
  open: (n: number, button: HTMLButtonElement) => void
}

export function Cites({ ids, refs }: { ids: string[]; refs: References }) {
  const copy = useAnalysisContent()
  const numbers = ids.map((id) => refs.numbers.get(id)).filter((n) => n !== undefined)
  if (!numbers.length)
    return (
      <Term hint={copy.speculationHint}>
        <Badge
          asChild
          variant="outline"
          className="cursor-help border-dashed border-input align-[2px]"
        >
          <button type="button">{copy.speculation}</button>
        </Badge>
      </Term>
    )
  return numbers.map((n) => (
    <Button
      key={n}
      variant="ghost"
      size="xs"
      aria-label={copy.evidence.cite(n)}
      aria-pressed={refs.selected === n}
      onClick={(event) => refs.open(n, event.currentTarget)}
      className="h-auto rounded-sm px-0.5 py-0 align-baseline text-sm font-semibold text-(--link) tabular-nums hover:bg-primary/10 hover:text-(--link) aria-pressed:bg-primary aria-pressed:text-primary-foreground dark:text-chart-3 dark:hover:text-chart-3 dark:aria-pressed:text-primary-foreground"
    >
      [{n}]
    </Button>
  ))
}

export function Sentence({ claim, refs }: { claim: Claim; refs: References }) {
  const cut = claim.text.lastIndexOf(' ') + 1
  return (
    <>
      {claim.text.slice(0, cut)}
      <span className="whitespace-nowrap">
        {claim.text.slice(cut)} <Cites ids={claim.citationIds} refs={refs} />
      </span>{' '}
    </>
  )
}

export function Paragraph({ claims, refs }: { claims: Claim[]; refs: References }) {
  return (
    <p className="max-w-[72ch]">
      {claims.map((claim, i) => (
        <Sentence key={i} claim={claim} refs={refs} />
      ))}
    </p>
  )
}
