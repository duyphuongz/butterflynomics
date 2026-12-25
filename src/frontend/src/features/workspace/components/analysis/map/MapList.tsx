import { CornerDownRight } from 'lucide-react'
import { useAnalysisContent } from '@/features/workspace/content'
import { useMapContent } from '@/features/workspace/mapContent'
import type { TreeItem } from './buildTree'
import { DirectionMark } from './DirectionMark'
import type { Highlight } from './MapDiagram'

type Props = {
  tree: TreeItem[]
  language: string
  highlight?: Highlight
  selectedNode?: string
  onNode: (name: string, from: HTMLButtonElement) => void
}

export function MapList(props: Props) {
  const copy = useMapContent()
  return (
    <div role="group" aria-label={copy.listLabel}>
      <Branch {...props} items={props.tree} />
    </div>
  )
}

function Branch({ items, ...props }: Props & { items: TreeItem[] }) {
  const copy = useMapContent()
  const { relation: relations } = useAnalysisContent()
  const { language, highlight, selectedNode, onNode } = props
  return (
    <ol className="space-y-2">
      {items.map(({ id, node, relation, children }) => {
        const dim = highlight && !highlight.nodes.has(node.name)
        return (
          <li key={id} className="space-y-2">
            <button
              type="button"
              data-node={node.name}
              data-dim={dim || undefined}
              aria-pressed={selectedNode === node.name}
              onClick={(event) => onNode(node.name, event.currentTarget)}
              className="flex w-full cursor-pointer flex-wrap items-center gap-x-3 gap-y-0.5 rounded-lg border border-foreground/20 bg-background px-3 py-2 text-left hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:border-primary aria-pressed:ring-2 aria-pressed:ring-primary data-dim:border-foreground/10 data-dim:*:opacity-45"
            >
              <span className="min-w-0 flex-1 basis-40">
                <span lang={language} className="block text-sm leading-5 font-semibold">
                  {node.name}
                </span>
                <span className="flex items-center gap-1 text-xs text-ink-muted">
                  {relation ? (
                    <>
                      <CornerDownRight aria-hidden className="size-3 shrink-0" />
                      {relations[relation]}
                    </>
                  ) : (
                    copy.policy
                  )}
                </span>
              </span>
              <DirectionMark node={node} className="w-28 shrink-0" />
            </button>
            {children.length > 0 && (
              <div className="ml-2 border-l pl-3 sm:ml-3 sm:pl-4">
                <Branch {...props} items={children} />
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}
