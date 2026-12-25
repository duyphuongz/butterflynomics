import { matchPath, type Location } from 'react-router-dom'
import { ROUTES } from '@/config/appConfig'

export function nodePath(id: string) {
  return ROUTES.adminNode.replace(':nodeId', encodeURIComponent(id))
}

// Giữ nơi vào đồ thị khi đi tiếp qua nhiều đối tượng. Chỉ mang theo một bước
// và trang cha của bài, tránh nhân đôi lịch sử khi đi qua lại giữa bài và đồ thị.
export function nodeState({ pathname, search, state }: Location) {
  if (matchPath(ROUTES.adminNode, pathname)) return state
  if (matchPath(ROUTES.adminAnalysis, pathname)) {
    return {
      pathname,
      search,
      analysis: { pathname: state?.pathname, search: state?.search, step: state?.step },
    }
  }
  return { pathname, search }
}
