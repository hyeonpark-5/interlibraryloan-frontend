import { api } from '@/lib/api/client'
import type { MyInfo } from '@/lib/api/types'

export const meQueryKey = (userId: number | null) => ['me', userId] as const

/**
 * 내 정보. userId를 주면 저장된 계정 대신 그 계정으로 물어본다.
 * 계정을 고르기 전에 쓸 수 있는 계정인지 확인할 때 쓴다.
 */
export function fetchMe(userId?: number): Promise<MyInfo> {
  return api<MyInfo>('/api/me', { userId })
}
