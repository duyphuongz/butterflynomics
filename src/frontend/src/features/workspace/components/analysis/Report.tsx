import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { List, Quote } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAnalysisContent } from '@/features/workspace/content'
import type { AnalysisDetail } from '@/types/analysis.types'
import { Evidence, type Selection } from './Evidence'
import { ReportInfo } from './ReportInfo'
import { ReportPaper } from './ReportPaper'

const wideQuery = '(min-width: 1280px)'
function subscribe(change: () => void) {
  const query = window.matchMedia(wideQuery)
  query.addEventListener('change', change)
  return () => query.removeEventListener('change', change)
}

type SectionId = keyof ReturnType<typeof useAnalysisContent>['sections']
type Tool = 'contents' | 'evidence' | 'info'

function useContents(wide: boolean, hasRanking: boolean) {
  const { sections } = useAnalysisContent()
  const [current, setCurrent] = useState<SectionId>('summary')
  const pinnedTop = useRef<number | null>(null)
  const ids = (Object.keys(sections) as SectionId[]).filter((id) =>
    id === 'info' ? !wide : hasRanking || !['mechanisms', 'adverse', 'beneficial'].includes(id),
  )
  function go(id: SectionId) {
    const heading = document.getElementById('h-' + id)
    const box = heading?.closest('.workspace-scroll')
    if (!heading) return
    if (box) {
      box.scrollTop += heading.getBoundingClientRect().top - box.getBoundingClientRect().top - 24
      // Hai mục cuối có thể cùng đưa vùng cuộn tới đáy.
      pinnedTop.current = box.scrollTop
    }
    setCurrent(id)
    heading.focus({ preventScroll: true })
  }
  useEffect(() => {
    const box = document.getElementById('summary')?.closest('.workspace-scroll')
    if (!box) return
    const headings = Array.from(box.querySelectorAll('section[aria-labelledby] > h2'))
    function spy() {
      if (!box || box.scrollTop === pinnedTop.current) return
      pinnedTop.current = null
      const top = box.getBoundingClientRect().top + 120
      const end = box.scrollTop > 0 && box.scrollTop + box.clientHeight >= box.scrollHeight - 4
      const active = end
        ? headings.at(-1)
        : headings.filter((h) => h.getBoundingClientRect().top < top).at(-1)
      setCurrent((active?.parentElement?.id as SectionId) ?? 'summary')
    }
    spy()
    box.addEventListener('scroll', spy, { passive: true })
    return () => box.removeEventListener('scroll', spy)
  }, [wide, hasRanking])
  return { ids, current, go }
}

type ReportProps = {
  item: Extract<AnalysisDetail, { status: 'COMPLETED' }>
  /** Khối nằm ngoài trang giấy, trên đầu báo cáo (kết quả chấm của spec 013). */
  before?: ReactNode
}

export function Report({ item, before }: ReportProps) {
  const wide = useSyncExternalStore(subscribe, () => window.matchMedia(wideQuery).matches)
  // Đổi bố cục sẽ thay các nút trích dẫn. Không giữ Sheet hay focus trên nút cũ.
  return <Reader key={wide ? 'desktop' : 'compact'} item={item} before={before} wide={wide} />
}

function Reader({ item, before, wide }: ReportProps & { wide: boolean }) {
  const { report } = item
  const { tools, sections } = useAnalysisContent()
  const [tab, setTab] = useState<Tool>('contents')
  const [selection, pick] = useState<Selection>()
  const [open, setOpen] = useState(false)
  const opener = useRef<HTMLButtonElement | null>(null)
  const jump = useRef<SectionId | null>(null)
  const { ids, current, go } = useContents(wide, !!report.ranking)

  function show(tool: 'contents' | 'evidence', from: HTMLButtonElement, n?: number) {
    opener.current = from
    pick(n ? { n, origin: from } : undefined)
    setTab(tool)
    setOpen(!wide)
  }
  function giveBack() {
    if (wide) {
      selection?.origin?.focus()
      pick(undefined)
    } else setOpen(false)
  }
  useEffect(() => {
    if (!wide || !selection) return
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      selection?.origin?.focus()
      pick(undefined)
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [selection, wide])

  const contents = (
    <nav aria-label={tools.contents}>
      <ol className="border-l">
        {ids.map((id) => (
          <li key={id}>
            <Button
              variant="ghost"
              aria-current={current === id ? 'location' : undefined}
              onClick={() => {
                if (wide) go(id)
                else {
                  jump.current = id
                  setOpen(false)
                }
              }}
              className="-ml-px h-auto w-full justify-start rounded-l-none border-0 border-l-2 border-transparent px-3 py-2 text-left leading-snug font-normal whitespace-normal text-ink-muted aria-[current]:border-primary aria-[current]:font-semibold aria-[current]:text-foreground"
            >
              {sections[id]}
            </Button>
          </li>
        ))}
      </ol>
    </nav>
  )
  const evidence = (
    <Evidence
      report={report}
      selection={selection}
      onPick={pick}
      onReturn={giveBack}
      inSheet={!wide}
    />
  )
  const paper = (
    <ReportPaper
      item={item}
      wide={wide}
      refs={{
        numbers: new Map(report.citations.map(({ id }, i) => [id, i + 1])),
        selected: selection?.n,
        open: (n, from) => show('evidence', from, n),
      }}
    />
  )
  if (wide)
    return (
      <div className="mx-auto grid w-full max-w-[90rem] shrink-0 grid-cols-[minmax(0,1fr)_320px] items-start gap-4">
        <div className="flex min-w-0 flex-col gap-4">
          {before}
          {paper}
        </div>
        <aside aria-label={tools.label} className="sticky top-0">
          <Card className="max-h-[calc(100svh-6.5rem)] gap-0 py-0 [overflow-wrap:anywhere]">
            <Tabs
              value={tab}
              onValueChange={(value) => {
                setTab(value as Tool)
                pick(undefined)
              }}
              className="min-h-0 gap-0"
            >
              <TabsList aria-label={tools.label} className="shrink-0">
                <TabsTrigger value="contents">{tools.contents}</TabsTrigger>
                <TabsTrigger value="evidence">{tools.evidence}</TabsTrigger>
                <TabsTrigger value="info">{tools.info}</TabsTrigger>
              </TabsList>
              <TabsContent
                value="contents"
                className="workspace-scroll min-h-0 overflow-y-auto p-4"
              >
                {contents}
              </TabsContent>
              <TabsContent
                value="evidence"
                className="workspace-scroll min-h-0 overflow-y-auto p-4"
              >
                {evidence}
              </TabsContent>
              <TabsContent value="info" className="workspace-scroll min-h-0 overflow-y-auto p-4">
                <ReportInfo report={report} />
              </TabsContent>
            </Tabs>
          </Card>
        </aside>
      </div>
    )
  return (
    <>
      {before && <div className="mx-auto w-full max-w-4xl shrink-0">{before}</div>}
      {paper}
      <div className="sticky -bottom-4 z-10 -mx-4 mt-auto -mb-4 flex gap-2 border-t bg-background px-4 py-2.5 md:-bottom-6 md:-mx-6 md:-mb-6 lg:-bottom-4 lg:-mb-4">
        <Button
          variant="outline"
          size="lg"
          className="flex-1"
          onClick={(event) => show('contents', event.currentTarget)}
        >
          <List aria-hidden />
          {tools.contents}
        </Button>
        <Button
          variant="outline"
          size="lg"
          className="flex-1"
          onClick={(event) => show('evidence', event.currentTarget)}
        >
          <Quote aria-hidden />
          {tools.evidence}
        </Button>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          aria-describedby={undefined}
          className="max-h-[70svh] gap-0 rounded-t-xl [overflow-wrap:anywhere]"
          onOpenAutoFocus={(event) => {
            if (selection) event.preventDefault()
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            if (jump.current) go(jump.current)
            else opener.current?.focus({ preventScroll: true })
            jump.current = null
            pick(undefined)
          }}
        >
          <SheetHeader className="shrink-0 border-b py-3">
            <SheetTitle>{tab === 'contents' ? tools.contents : tools.evidence}</SheetTitle>
          </SheetHeader>
          <div className="workspace-scroll overflow-y-auto p-4">
            {tab === 'contents' ? contents : evidence}
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
