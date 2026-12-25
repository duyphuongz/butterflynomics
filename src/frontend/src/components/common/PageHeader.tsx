import { useEffect, useRef, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link, useLocation, type LinkProps } from 'react-router-dom'

const TEXT_LINK =
  'rounded-sm font-medium text-(--link) underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring dark:text-chart-3'
export function Go({ className = '', ...props }: LinkProps) {
  return <Link className={TEXT_LINK + ' ' + className} {...props} />
}
export const More = ({ to, children }: { to: LinkProps['to']; children: ReactNode }) => (
  <Go to={to} className="flex shrink-0 items-center gap-1">
    {children}
    <ArrowRight aria-hidden className="size-3.5" />
  </Go>
)
export const Back = ({ to, state, children }: Pick<LinkProps, 'to' | 'state' | 'children'>) => (
  <Go to={to} state={state} className="flex w-fit items-center gap-1 text-sm">
    <ArrowLeft aria-hidden className="size-3.5" />
    {children}
  </Go>
)

export function Title({
  title,
  note,
  side,
}: {
  title: ReactNode
  note?: ReactNode
  side?: ReactNode
}) {
  const { pathname } = useLocation()
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const h1 = heading.current
    const scroller = h1?.closest('.workspace-scroll')
    if (scroller) scroller.scrollTop = 0
    h1?.focus({ preventScroll: true })
  }, [pathname])
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0 [overflow-wrap:anywhere]">
        <h1
          ref={heading}
          tabIndex={-1}
          className="font-heading text-2xl font-semibold tracking-tight outline-none"
        >
          {title}
        </h1>
        {note && <p className="text-sm text-ink-muted">{note}</p>}
      </div>
      {side}
    </div>
  )
}
