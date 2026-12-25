import type { ReactNode } from 'react'
import { Link, matchPath, useLocation } from 'react-router-dom'
import { ROUTES } from '@/config/appConfig'
import { useLanguage } from '@/hooks/useLanguage'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from '@/components/ui/breadcrumb'

/** Current page segment shown in the header — pass a nav item or `{ title, icon? }`. */
export type AppBreadcrumbPage = {
  title: string
  icon?: ReactNode
}

export function AppBreadcrumbs({ page }: { page?: AppBreadcrumbPage | null }) {
  const { pathname } = useLocation()
  const language = useLanguage()
  const invoice = matchPath(ROUTES.billingInvoice, pathname)
  if (!page?.title) {
    return null
  }

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {invoice && (
          <BreadcrumbItem>
            <Link to={ROUTES.billingInvoices}>
              {language === 'vi' ? 'Hóa đơn và thanh toán' : 'Invoices and payment'}
            </Link>
            <span aria-hidden="true" className="mx-2">
              /
            </span>
          </BreadcrumbItem>
        )}
        <BreadcrumbItem>
          <BreadcrumbPage className="flex items-center gap-2 [&>svg]:size-3.5">
            {page.icon}
            {invoice ? invoice.params.id : page.title}
          </BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  )
}
