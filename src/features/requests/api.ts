import { api } from '@/lib/api/client'
import type {
  PageResponse,
  PatronLoanRequestDetail,
  PatronLoanRequestSummary,
  PatronRequestScope,
  RequestLoanBody,
  RequestLoanResponse,
} from '@/lib/api/types'

export const patronRequestKeys = {
  all: ['patron-requests'] as const,
  list: (scope: PatronRequestScope, page: number, size: number) =>
    ['patron-requests', 'list', scope, page, size] as const,
  detail: (loanRequestId: number) => ['patron-requests', 'detail', loanRequestId] as const,
}

/** 고른 자료 한 권을 상호대차로 신청한다. 사전 차단에 걸리면 422와 걸린 이유가 온다 */
export function requestLoan(itemId: number): Promise<RequestLoanResponse> {
  const body: RequestLoanBody = { itemId }
  return api<RequestLoanResponse>('/api/patron/loan-requests', { method: 'POST', body })
}

interface MyRequestsParams {
  scope: PatronRequestScope
  /** 쪽 번호. 0부터 센다 */
  page: number
  size: number
}

/** 내 신청 목록. 최근에 신청한 것부터 온다 */
export function fetchMyRequests(
  params: MyRequestsParams,
  signal?: AbortSignal,
): Promise<PageResponse<PatronLoanRequestSummary>> {
  return api<PageResponse<PatronLoanRequestSummary>>('/api/patron/loan-requests', { query: { ...params }, signal })
}

/** 내 신청 한 건. 남의 신청은 없는 것으로 응답한다 */
export function fetchMyRequest(loanRequestId: number, signal?: AbortSignal): Promise<PatronLoanRequestDetail> {
  return api<PatronLoanRequestDetail>(`/api/patron/loan-requests/${loanRequestId}`, { signal })
}

/** 발송 전이거나 발송 불가로 확인된 내 신청을 취소한다 */
export function cancelMyRequest(loanRequestId: number): Promise<void> {
  return api(`/api/patron/loan-requests/${loanRequestId}/cancel`, { method: 'POST' })
}
