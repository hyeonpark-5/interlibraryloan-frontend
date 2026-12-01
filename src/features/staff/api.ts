import { api } from '@/lib/api/client'
import type { LoanRequestStatus, PageResponse, StaffLoanRequestSummary, StaffRequestSide } from '@/lib/api/types'

/**
 * 사서의 요청 목록 조건.
 * 요청 번호가 있으면 백엔드는 그 번호로만 찾고 나머지 조건은 보지 않는다. 없으면 어느 쪽 목록인지가 꼭 있어야 한다.
 */
export interface StaffRequestsParams {
  side?: StaffRequestSide
  status?: LoanRequestStatus
  requestNo?: string
  /** 쪽 번호. 0부터 센다 */
  page: number
  size: number
}

export const staffRequestKeys = {
  all: ['staff-requests'] as const,
  list: (params: StaffRequestsParams) => ['staff-requests', 'list', params] as const,
}

/** 우리 도서관의 요청 목록. 먼저 들어온 것부터 온다 */
export function fetchStaffRequests(
  params: StaffRequestsParams,
  signal?: AbortSignal,
): Promise<PageResponse<StaffLoanRequestSummary>> {
  return api<PageResponse<StaffLoanRequestSummary>>('/api/staff/loan-requests', { query: { ...params }, signal })
}
