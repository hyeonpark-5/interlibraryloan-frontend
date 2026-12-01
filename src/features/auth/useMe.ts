import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useSyncExternalStore } from 'react'
import { useNavigate } from 'react-router'
import { clearSession, getSessionUserId, subscribeSession } from '@/lib/session'
import { fetchMe, meQueryKey } from './api'

/** 지금 고른 계정 id. 고르지 않았으면 null */
export function useSessionUserId(): number | null {
  return useSyncExternalStore(subscribeSession, getSessionUserId)
}

/** 지금 고른 계정의 내 정보. 계정을 고르지 않았으면 불러오지 않는다 */
export function useMe() {
  const userId = useSessionUserId()
  return useQuery({
    queryKey: meQueryKey(userId),
    queryFn: () => fetchMe(userId ?? undefined),
    enabled: userId !== null,
    staleTime: Infinity,
  })
}

/** 계정을 내려놓고 계정 고르기 화면으로 간다. 앞 계정이 본 자료는 모두 지운다 */
export function useSignOut(): () => void {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return useCallback(() => {
    clearSession()
    queryClient.clear()
    navigate('/login', { replace: true })
  }, [queryClient, navigate])
}
