import { useParams } from 'react-router-dom'
import { ProviderPage } from '@/features/admin/providers/ProviderPage'

export function AdminProvider() {
  const { provider } = useParams()
  return provider ? <ProviderPage key={provider} id={provider} /> : null
}
