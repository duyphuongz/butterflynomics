import { useEffect, useId, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { Bad } from '@/components/common/Feedback'
import { Input } from '@/components/ui/input'
import { useAdminContent } from '@/features/admin/content'
import { nodePath, nodeState } from '@/features/admin/navigation'
import { searchAdminNodes } from '@/features/admin/services/adminApi'
import type { AdminNodeMatch } from '@/types/admin.types'

export function NodeSearch() {
  const t = useAdminContent()
  const navigate = useNavigate()
  const location = useLocation()
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [result, setResult] = useState<AdminNodeMatch[] | null>()
  const query = open ? text.trim() : ''
  const expanded = !!query

  useEffect(() => {
    if (!query) return
    let current = true
    const timer = window.setTimeout(() => {
      searchAdminNodes(query).then(
        (items) => {
          if (current) setResult(items)
        },
        () => {
          if (current) setResult(null)
        },
      )
    }, 250)
    return () => {
      current = false
      window.clearTimeout(timer)
    }
  }, [query])

  function close() {
    setOpen(false)
    setActive(-1)
    setResult(undefined)
  }

  useEffect(() => {
    if (!expanded) return
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) close()
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [expanded])

  function select(item: AdminNodeMatch) {
    close()
    setText('')
    const to = nodePath(item.id)
    if (location.pathname === to) {
      const title = root.current?.closest('main')?.querySelector('h1')
      title?.focus()
      return
    }
    void navigate(to, { state: nodeState(location) })
  }

  const message =
    result === undefined ? (
      t.searching
    ) : result === null ? (
      <Bad>{t.searchError}</Bad>
    ) : !result.length ? (
      t.noResults
    ) : null

  return (
    <div ref={root} className="relative ml-auto w-full min-w-0 sm:w-72">
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink-muted"
      />
      <Input
        type="search"
        role="combobox"
        aria-label={t.searchGraph}
        aria-autocomplete="list"
        aria-controls={expanded ? id : undefined}
        aria-expanded={expanded}
        aria-activedescendant={active < 0 ? undefined : id + '-' + active}
        autoComplete="off"
        placeholder={t.searchHint}
        className="pl-8 placeholder:text-ink-muted"
        value={text}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={close}
        onChange={(event) => {
          const value = event.target.value
          if (value.trim() !== query) setResult(undefined)
          setActive(-1)
          setText(value)
          setOpen(true)
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return
          if (event.key === 'Escape' && expanded) {
            event.preventDefault()
            close()
          } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            setOpen(true)
            if (!result?.length) return
            const next =
              event.key === 'ArrowDown'
                ? (active + 1) % result.length
                : active <= 0
                  ? result.length - 1
                  : active - 1
            setActive(next)
            document.getElementById(id + '-' + next)?.scrollIntoView?.({ block: 'nearest' })
          } else if (event.key === 'Enter' && result?.length) {
            event.preventDefault()
            select(result[Math.max(0, active)])
          }
        }}
      />
      {expanded && (
        <div className="absolute inset-x-0 top-full z-20 mt-1 rounded-lg bg-popover p-1 text-sm shadow-md ring-1 ring-foreground/10">
          {message && (
            <div role="status" className="px-2 py-1.5 text-ink-muted">
              {message}
            </div>
          )}
          <ul
            role="listbox"
            id={id}
            aria-label={t.searchGraph}
            className="max-h-[40dvh] overflow-auto"
            onMouseDown={(event) => event.preventDefault()}
          >
            {result?.map((item, i) => (
              <li
                role="option"
                key={item.id}
                id={id + '-' + i}
                aria-selected={active === i}
                onClick={() => select(item)}
                className="flex cursor-pointer justify-between gap-2 rounded-md px-2 py-1.5 [overflow-wrap:anywhere] hover:bg-foreground/5 aria-selected:bg-foreground/10"
              >
                <span>{item.name}</span>
                <span className="shrink-0 text-xs text-ink-muted">{t.nodeKinds[item.kind]}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
