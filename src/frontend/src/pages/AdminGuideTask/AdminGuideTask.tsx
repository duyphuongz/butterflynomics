import { useParams } from 'react-router-dom'
import { GuidePage } from '@/features/admin/guide/GuidePage'

export function AdminGuideTask() {
  const { task } = useParams()
  // key: đổi sang việc khác thì bỏ bản đang sửa của việc trước.
  return <GuidePage key={task} slug={task} />
}
