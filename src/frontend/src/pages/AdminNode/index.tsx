import { useParams } from 'react-router-dom'
import { AdminNodePage } from '@/features/admin/components/AdminNodePage'

export function AdminNode() {
  const { nodeId } = useParams()
  return nodeId ? <AdminNodePage id={nodeId} key={nodeId} /> : null
}
