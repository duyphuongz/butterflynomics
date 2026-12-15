import { useSyncExternalStore } from 'react'
import { getSession, subscribe, type Session } from './sessionStore'

/** Đọc phiên đăng nhập trong component; component render lại khi phiên đổi. */
export function useSession(): Session {
  return useSyncExternalStore(subscribe, getSession)
}
