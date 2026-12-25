import { useEffect, useRef, useState, type Ref } from 'react'
import { flushSync } from 'react-dom'
import { useSearchParams } from 'react-router-dom'
import { Panel } from '@/components/common/Panel'
import { ReadError } from '@/components/common/ReadError'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useLedgerContent } from '@/features/ledger/content'
import { getLedger } from '@/features/ledger/services/ledgerApi'
import { useResource } from '@/hooks/useResource'
import { LedgerEntries } from './LedgerEntries'
import { LedgerLoading } from './LedgerLoading'

/** Radix Select không nhận value rỗng, nên "Tất cả" có giá trị riêng và không ghi vào URL. */
const ALL = 'ALL'

function Filter({
  label,
  value,
  options,
  onChange,
  ref,
}: {
  label: string
  value: string
  options: Record<string, string>
  onChange: (value: string) => void
  ref?: Ref<HTMLButtonElement>
}) {
  const t = useLedgerContent()
  return (
    <div className="flex flex-col gap-1 text-sm sm:flex-row sm:items-center sm:gap-2">
      <span aria-hidden>{label}</span>
      <Select value={value || ALL} onValueChange={(next) => onChange(next === ALL ? '' : next)}>
        <SelectTrigger ref={ref} aria-label={label} className="max-sm:w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper" align="start">
          <SelectItem value={ALL}>{t.all}</SelectItem>
          {Object.entries(options).map(([key, text]) => (
            <SelectItem key={key} value={key}>
              {text}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

/** Một bộ lọc một lượt tải: đổi bộ lọc thì gắn key mới, câu trả lời cũ bị bỏ. */
function Results({ query, onClear }: { query: string; onClear: () => void }) {
  const t = useLedgerContent()
  const load = (cursor?: string) => getLedger(new URLSearchParams(query), cursor)
  const { data: page, error, reload, replace } = useResource(() => load())
  const [busy, setBusy] = useState(false)
  const [moreError, setMoreError] = useState<unknown>()
  const container = useRef<HTMLDivElement>(null)
  const more = useRef<HTMLButtonElement>(null)
  const footer = useRef<HTMLDivElement>(null)
  const focusEntry = useRef('')

  // Trang cuối làm nút "Xem thêm" biến mất: chuyển focus tới dòng mới đầu tiên.
  useEffect(() => {
    if (!focusEntry.current) return
    const rows = [
      ...container.current!.querySelectorAll<HTMLElement>(`[data-entry="${focusEntry.current}"]`),
    ]
    focusEntry.current = ''
    const visible = rows.find((row) => row.getClientRects().length) ?? rows[0]
    visible?.focus({ preventScroll: true })
  }, [page])

  async function loadMore() {
    if (!page?.nextCursor || busy) return
    setBusy(true)
    setMoreError(undefined)
    try {
      const next = await load(page.nextCursor)
      if (!next.nextCursor && document.activeElement === more.current)
        focusEntry.current = next.items[0]?.analysisId ?? ''
      replace({ items: [...page.items, ...next.items], nextCursor: next.nextCursor })
    } catch (failure) {
      const hadFocus = document.activeElement === more.current
      // "Thử lại" thay chỗ nút đang giữ focus: đưa focus sang đó, đừng để rơi về đầu trang.
      flushSync(() => setMoreError(failure))
      if (hadFocus) footer.current?.querySelector('button')?.focus()
    } finally {
      setBusy(false)
    }
  }

  if (!page)
    return error !== undefined ? (
      <div className="p-4">
        <ReadError error={error} reload={reload} />
      </div>
    ) : (
      <LedgerLoading lines={6} />
    )

  if (!page.items.length)
    return query ? (
      <div data-no-match className="flex flex-col items-start gap-3 p-4">
        <p role="status">{t.noMatches}</p>
        <Button type="button" variant="outline" onClick={onClear}>
          {t.clear}
        </Button>
      </div>
    ) : (
      <p className="p-4">{t.empty}</p>
    )

  return (
    <div ref={container}>
      <LedgerEntries items={page.items} />
      {page.nextCursor && (
        // Lỗi thì "Thử lại" thay chỗ nút "Xem thêm": một chỗ chỉ một hành động.
        <div ref={footer} className="border-t p-4">
          {moreError !== undefined ? (
            <ReadError
              error={moreError}
              reload={() => {
                // Nút "Thử lại" biến mất ngay: dựng lại "Xem thêm" rồi đưa focus về đó.
                flushSync(() => setMoreError(undefined))
                more.current?.focus()
                void loadMore()
              }}
            />
          ) : (
            // aria-disabled thay cho disabled để nút không mất focus trong lúc tải.
            <Button
              ref={more}
              type="button"
              variant="outline"
              aria-disabled={busy}
              className="aria-disabled:opacity-50"
              onClick={() => void loadMore()}
            >
              {busy ? t.loading : t.more}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

export function LedgerList() {
  const t = useLedgerContent()
  const [params, setParams] = useSearchParams()
  const statusFilter = useRef<HTMLButtonElement>(null)

  // Giá trị lạ trên URL coi như "Tất cả".
  const read = (key: string, options: object) => {
    const value = params.get(key) ?? ''
    return Object.hasOwn(options, value) ? value : ''
  }
  const status = read('status', t.statuses)
  const family = read('family', t.families)
  const query = new URLSearchParams(
    Object.entries({ status, family }).filter(([, value]) => value),
  ).toString()

  const apply = (change: Record<string, string>) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(change)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { preventScrollReset: true })
  }
  const clear = () => {
    apply({ status: '', family: '' })
    // Nút vừa bấm sẽ biến mất.
    statusFilter.current?.focus()
  }

  return (
    <Panel title={t.listTitle} note={t.filterNote} className="group/list">
      <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:flex-wrap sm:items-center">
        <Filter
          ref={statusFilter}
          label={t.status}
          value={status}
          options={t.statuses}
          onChange={(value) => apply({ status: value })}
        />
        <Filter
          label={t.family}
          value={family}
          options={t.families}
          onChange={(value) => apply({ family: value })}
        />
        {query && (
          // Khi không có kết quả, nút "Bỏ lọc" nằm cạnh câu báo nên ẩn nút ở đây.
          <Button
            type="button"
            variant="ghost"
            className="self-start group-has-data-no-match/list:hidden sm:self-auto"
            onClick={clear}
          >
            {t.clear}
          </Button>
        )}
      </div>
      <Results key={query} query={query} onClear={clear} />
    </Panel>
  )
}
