import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { adminRange } from '@/features/admin/format'
import { AdminHeader } from './AdminHeader'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useSiteContent } from '@/config/siteContent'
import { useAdminContent } from '@/features/admin/content'
import { getMetrics } from '@/features/admin/services/adminApi'
import { useResource } from '@/hooks/useResource'
import type { Range, AdminMetrics } from '@/types/admin.types'
import { Attention } from './Attention'
import { Indicators } from './Indicators'
import { Operations } from './Operations'
import { Budget, Spending } from './Spending'

function Loading() {
  const { routeLoading } = useSiteContent()
  return (
    <div aria-busy="true" className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <span role="status" className="sr-only">
        {routeLoading}
      </span>
      {[
        'col-span-full',
        'md:col-span-2 xl:col-span-3',
        'md:col-span-2 xl:col-span-1',
        ...Array<string>(4).fill('md:col-span-2'),
      ].map((span, i) => (
        <Card key={i} className={'min-w-0 gap-4 p-4 ' + span}>
          <Skeleton className="h-5 w-1/3 bg-foreground/10" />
          <Skeleton className="h-40 bg-foreground/10" />
        </Card>
      ))}
    </div>
  )
}

function Dashboard({ data, range }: { data: AdminMetrics; range: Range }) {
  const [open, setOpen] = useState<string>()
  const t = useAdminContent()
  function showError(id: string) {
    setOpen(id)
    const button = document.getElementById('error-' + id)
    button?.scrollIntoView({ block: 'center' })
    button?.focus({ preventScroll: true })
  }
  return (
    <>
      <Attention data={data} range={range} onError={showError} />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Spending data={data} range={range} />
        <Budget data={data} />
        <Indicators data={data} range={range} />
        <Operations data={data} period={t.ranges[range]} open={open} onOpen={setOpen} />
      </div>
    </>
  )
}

export function AdminOverview() {
  const t = useAdminContent()
  const [params] = useSearchParams()
  const range = adminRange(params)
  const resource = useResource(async () => ({ range, ...(await getMetrics(range)) }), {
    key: range,
    refreshEveryMs: 60000,
  })
  const { data, status } = resource
  return (
    <>
      <AdminHeader title={t.overview} range={range} resource={resource} />
      {status === 'loading' && <Loading />}
      {data && <Dashboard data={data} range={data.range} />}
    </>
  )
}
