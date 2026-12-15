import { ListOrdered } from 'lucide-react'
import { useOverviewContent } from '@/features/workspace/content'
import { OverviewCard } from './OverviewCard'

export function Welcome() {
  const copy = useOverviewContent()
  return (
    <OverviewCard title={copy.welcome} icon={ListOrdered} wide>
      <ol className="grid list-decimal gap-4 pl-5 leading-relaxed marker:font-semibold marker:text-primary lg:grid-cols-3 lg:gap-10">
        {copy.steps.map((step) => (
          <li key={step} className="pl-1">
            {step}
          </li>
        ))}
      </ol>
    </OverviewCard>
  )
}
