import type { BadgeTone } from '@/components/ui/Badge'
import type {
  ActorRelation,
  ActorType,
  InspectionResult,
  ItemStatus,
  LenderReasonCode,
  LoanRequestAction,
  LoanRequestStatus,
  ShipmentDirection,
} from '@/lib/api/types'

/** 사서가 할 수 있는 행동. 신청은 이용자만 한다 */
export type StaffAction = Exclude<LoanRequestAction, 'REQUEST'>

export const ACTION_LABEL: Record<LoanRequestAction, string> = {
  REQUEST: '신청',
  SHIP: '발송',
  MARK_UNFULFILLABLE: '발송 불가 확인',
  RESUME: '발송 재개',
  CANCEL: '취소',
  ARRIVE: '도착 확인',
  CHECK_OUT: '대출 처리',
  EXPIRE_PICKUP: '미수령 처리',
  CHECK_IN: '반납',
  REPORT_LOST: '분실 처리',
  RETURN_SHIP: '회송',
  COMPLETE: '검수 완료',
}

/** 버튼을 놓는 순서. 책을 앞으로 보내는 행동이 먼저, 요청을 멈추는 행동이 뒤다 */
export const ACTION_ORDER: StaffAction[] = [
  'SHIP',
  'RESUME',
  'ARRIVE',
  'CHECK_OUT',
  'CHECK_IN',
  'RETURN_SHIP',
  'COMPLETE',
  'MARK_UNFULFILLABLE',
  'EXPIRE_PICKUP',
  'CANCEL',
  'REPORT_LOST',
]

/** 되돌릴 수 없이 요청을 끝내는 행동. 버튼과 확인을 눈에 띄게 다르게 한다 */
export const DESTRUCTIVE_ACTIONS: ReadonlySet<StaffAction> = new Set<StaffAction>(['CANCEL', 'REPORT_LOST'])

/** 책을 다음 단계로 보내는 주된 행동 */
export const PRIMARY_ACTIONS: ReadonlySet<StaffAction> = new Set<StaffAction>([
  'SHIP',
  'RESUME',
  'ARRIVE',
  'CHECK_OUT',
  'CHECK_IN',
  'RETURN_SHIP',
  'COMPLETE',
])

/** 행동을 마친 뒤 화면 위에 띄우는 문구 */
export const ACTION_DONE_MESSAGE: Record<StaffAction, string> = {
  SHIP: '발송 처리했습니다',
  MARK_UNFULFILLABLE: '발송 불가로 기록했습니다',
  RESUME: '발송 대기로 되돌렸습니다',
  CANCEL: '요청을 취소했습니다',
  ARRIVE: '도착을 확인했습니다',
  CHECK_OUT: '대출 처리했습니다',
  EXPIRE_PICKUP: '미수령으로 처리했습니다',
  CHECK_IN: '반납받았습니다',
  REPORT_LOST: '분실로 처리했습니다',
  RETURN_SHIP: '회송 처리했습니다',
  COMPLETE: '검수를 마치고 요청을 끝냈습니다',
}

/** 지금 이 사서가 할 일이 없을 때, 누구 차례인지 알려주는 문구 */
export const WAITING_HINT: Record<LoanRequestStatus, string> = {
  REQUESTED: '제공관이 책을 보낼 차례입니다.',
  UNFULFILLABLE: '이용자의 취소를 기다리는 중입니다.',
  SHIPPED: '요청관이 도착을 확인할 차례입니다.',
  ARRIVED: '이용자가 찾아가기를 기다리는 중입니다.',
  ON_LOAN: '이용자가 빌려 간 상태입니다.',
  UNCLAIMED: '요청관이 책을 회송할 차례입니다.',
  RETURNED: '반납받은 도서관이 책을 회송할 차례입니다.',
  RETURN_SHIPPED: '제공관이 돌아온 책을 검수할 차례입니다.',
  COMPLETED: '끝난 요청입니다.',
  CANCELLED: '취소된 요청입니다.',
  LOST: '분실로 끝난 요청입니다.',
}

/** 보는 사서가 이 요청에서 어느 쪽인지 */
export const RELATION_LABEL: Record<ActorRelation, string> = {
  REQUESTER: '신청자',
  FAMILY: '가족',
  BORROWING_LIBRARIAN: '요청관',
  LENDING_LIBRARIAN: '제공관',
  RETURN_LIBRARIAN: '반납받은 도서관',
  OTHER_LIBRARIAN: '다른 참여 도서관',
  SYSTEM: '시스템',
  NONE: '관계없음',
}

export const ITEM_STATUS_LABEL: Record<ItemStatus, string> = {
  AVAILABLE: '대출 가능',
  ON_LOAN: '자관 대출 중',
  RESERVED: '상호대차 배정',
  LENT_OUT: '상호대차로 나감',
  MISSING: '소재 불명',
  DAMAGED: '훼손',
  IN_REPAIR: '수리 중',
  LOST: '분실',
  WITHDRAWN: '제적',
}

/** 자료 상태의 색. 서가에 있으면 초록, 상호대차로 묶였으면 하늘색·주색, 찾을 수 없거나 상했으면 분홍빨강이다 */
export const ITEM_STATUS_TONE: Record<ItemStatus, BadgeTone> = {
  AVAILABLE: 'emerald',
  ON_LOAN: 'primary',
  RESERVED: 'sky',
  LENT_OUT: 'primary',
  MISSING: 'rose',
  DAMAGED: 'rose',
  IN_REPAIR: 'amber',
  LOST: 'rose',
  WITHDRAWN: 'stone',
}

/**
 * 제공관 사서가 고르는 사유. 백엔드의 cancel_reason 표와 같은 이름을 쓴다.
 * 사유 목록을 주는 API가 없어 화면에 둔다.
 */
export const LENDER_REASONS: { code: LenderReasonCode; label: string; memoRequired: boolean }[] = [
  { code: 'NOT_ON_SHELF', label: '서가에 없음', memoRequired: false },
  { code: 'DAMAGED', label: '훼손', memoRequired: false },
  { code: 'NON_CIRCULATING', label: '상호대차 불가 자료', memoRequired: false },
  { code: 'OTHER', label: '기타', memoRequired: true },
]

export const INSPECTIONS: { code: InspectionResult; label: string; hint: string }[] = [
  { code: 'NORMAL', label: '정상', hint: '서가로 돌아갑니다' },
  { code: 'DAMAGED', label: '훼손', hint: '보낼 때 기록한 것보다 더 상했습니다' },
]

export const ACTOR_TYPE_LABEL: Record<ActorType, string> = {
  PATRON: '이용자',
  LIBRARIAN: '사서',
  SYSTEM: '시스템',
}

export const DIRECTION_LABEL: Record<ShipmentDirection, string> = {
  OUTBOUND: '발송',
  RETURN: '회송',
}

/** 상태 이력의 note에 실리는 코드의 이름. 취소 사유와 검수 결과가 코드로 남는다 */
const HISTORY_NOTE_LABEL: Record<string, string> = {
  PATRON_CANCEL: '이용자 취소',
  NOT_ON_SHELF: '서가에 없음',
  DAMAGED: '훼손',
  NON_CIRCULATING: '상호대차 불가 자료',
  OTHER: '기타',
  SHIP_DEADLINE_EXCEEDED: '발송 기한 초과',
  NORMAL: '정상',
}

/** 이력의 note를 사람이 읽는 말로. 코드가 아니면(분실 경위 등) 그대로 돌려준다 */
export function historyNoteText(note: string | null): string | null {
  if (!note) {
    return null
  }
  return HISTORY_NOTE_LABEL[note] ?? note
}
