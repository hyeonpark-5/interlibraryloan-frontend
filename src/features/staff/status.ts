import type { BadgeTone } from '@/components/ui/Badge'
import type { LoanRequestStatus, StaffRequestSide } from '@/lib/api/types'

/** 사서에게 보여주는 상태 이름. 백엔드는 사서용 문구를 주지 않아 화면이 정한다 */
export const STATUS_LABEL: Record<LoanRequestStatus, string> = {
  REQUESTED: '발송 대기',
  UNFULFILLABLE: '발송 불가',
  SHIPPED: '배송 중',
  ARRIVED: '수령 대기',
  ON_LOAN: '대출 중',
  UNCLAIMED: '미수령',
  RETURNED: '반납됨',
  RETURN_SHIPPED: '회송 중',
  COMPLETED: '완료',
  CANCELLED: '취소',
  LOST: '분실',
}

/** 상태의 색. 흘러가는 중은 하늘색, 멈춰서 누군가 챙겨야 하면 노랑, 끝났으면 초록·회색, 문제는 분홍빨강이다 */
export const STATUS_TONE: Record<LoanRequestStatus, BadgeTone> = {
  REQUESTED: 'sky',
  UNFULFILLABLE: 'amber',
  SHIPPED: 'sky',
  ARRIVED: 'amber',
  ON_LOAN: 'primary',
  UNCLAIMED: 'amber',
  RETURNED: 'sky',
  RETURN_SHIPPED: 'sky',
  COMPLETED: 'emerald',
  CANCELLED: 'stone',
  LOST: 'rose',
}

/** 상태 필터에 나오는 순서. 요청이 흘러가는 순서다 */
export const STATUS_ORDER: LoanRequestStatus[] = [
  'REQUESTED',
  'UNFULFILLABLE',
  'SHIPPED',
  'ARRIVED',
  'ON_LOAN',
  'UNCLAIMED',
  'RETURNED',
  'RETURN_SHIPPED',
  'COMPLETED',
  'CANCELLED',
  'LOST',
]

export const SIDE_LABEL: Record<StaffRequestSide, string> = {
  LENDING: '보내는 요청',
  BORROWING: '받는 요청',
  RETURNED_HERE: '반납받은 타관 책',
}
