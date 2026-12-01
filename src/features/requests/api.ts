import { api } from '@/lib/api/client'
import type { RequestLoanBody, RequestLoanResponse } from '@/lib/api/types'

export const patronRequestKeys = {
  all: ['patron-requests'] as const,
}

/** 고른 자료 한 권을 상호대차로 신청한다. 사전 차단에 걸리면 422와 걸린 이유가 온다 */
export function requestLoan(itemId: number): Promise<RequestLoanResponse> {
  const body: RequestLoanBody = { itemId }
  return api<RequestLoanResponse>('/api/patron/loan-requests', { method: 'POST', body })
}
