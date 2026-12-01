import { api } from '@/lib/api/client'
import type {
  CheckInBody,
  CheckOutBody,
  CompleteBody,
  LoanRequestStatus,
  MarkUnfulfillableBody,
  PageResponse,
  ReportLostBody,
  ShipmentBody,
  StaffCancelBody,
  StaffItemSummary,
  StaffLoanRequestDetail,
  StaffLoanRequestSummary,
  StaffRequestSide,
} from '@/lib/api/types'
import type { StaffAction } from './labels'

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
  detail: (loanRequestId: number) => ['staff-requests', 'detail', loanRequestId] as const,
}

/** 우리 도서관의 요청 목록. 먼저 들어온 것부터 온다 */
export function fetchStaffRequests(
  params: StaffRequestsParams,
  signal?: AbortSignal,
): Promise<PageResponse<StaffLoanRequestSummary>> {
  return api<PageResponse<StaffLoanRequestSummary>>('/api/staff/loan-requests', { query: { ...params }, signal })
}

/** 요청 한 건. 지금 이 사서가 할 수 있는 행동 목록이 함께 온다 */
export function fetchStaffRequest(loanRequestId: number, signal?: AbortSignal): Promise<StaffLoanRequestDetail> {
  return api<StaffLoanRequestDetail>(`/api/staff/loan-requests/${loanRequestId}`, { signal })
}

/** 행동마다 주소가 하나씩 있다. 상태 값을 직접 바꾸는 주소는 없다 */
const ACTION_PATH: Record<StaffAction, string> = {
  SHIP: 'ship',
  MARK_UNFULFILLABLE: 'mark-unfulfillable',
  RESUME: 'resume',
  CANCEL: 'cancel',
  ARRIVE: 'arrive',
  CHECK_OUT: 'check-out',
  EXPIRE_PICKUP: 'expire-pickup',
  CHECK_IN: 'check-in',
  REPORT_LOST: 'report-lost',
  RETURN_SHIP: 'return-ship',
  COMPLETE: 'complete',
}

export type StaffActionBody =
  | ShipmentBody
  | MarkUnfulfillableBody
  | StaffCancelBody
  | CheckOutBody
  | CheckInBody
  | ReportLostBody
  | CompleteBody

/** 요청에 행동을 한다. 입력이 없는 행동은 본문 없이 보낸다. 성공하면 본문 없이 204가 온다 */
export function performStaffAction(loanRequestId: number, action: StaffAction, body?: StaffActionBody): Promise<void> {
  return api(`/api/staff/loan-requests/${loanRequestId}/${ACTION_PATH[action]}`, { method: 'POST', body })
}

/**
 * 사서의 자료 찾기 조건. 둘 중 하나는 꼭 있어야 한다.
 * 등록번호가 있으면 백엔드는 모든 도서관의 자료에서 그 번호로만 찾는다. 검색어는 우리 도서관의 자료만 찾는다.
 */
export interface StaffItemsParams {
  barcode?: string
  keyword?: string
  /** 쪽 번호. 0부터 센다 */
  page: number
  size: number
}

export const staffItemKeys = {
  all: ['staff-items'] as const,
  list: (params: StaffItemsParams) => ['staff-items', 'list', params] as const,
}

/** 자료를 찾는다. 자료마다 진행 중인 상호대차 요청이 있으면 함께 온다 */
export function fetchStaffItems(
  params: StaffItemsParams,
  signal?: AbortSignal,
): Promise<PageResponse<StaffItemSummary>> {
  return api<PageResponse<StaffItemSummary>>('/api/staff/items', { query: { ...params }, signal })
}
