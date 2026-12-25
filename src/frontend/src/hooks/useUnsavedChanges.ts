import { useEffect } from 'react'
import { useBlocker } from 'react-router-dom'

/** Dùng với data router. Gắn một lần cho cả trang, truyền kết quả vào LeaveDialog. */
export function useUnsavedChanges(dirty: boolean) {
  const blocker = useBlocker(dirty)
  useEffect(() => {
    if (!dirty) return
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  return blocker
}
