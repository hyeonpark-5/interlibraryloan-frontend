import type { BadgeTone } from '@/components/ui/Badge'
import type { PatronStageCode } from '@/lib/api/types'

/**
 * 이용자 표시 단계의 색.
 * 진행은 하늘색, 이용자가 할 일이 있으면 노랑, 대출 중은 주색, 끝났으면 초록·회색, 문제는 분홍빨강이다.
 */
export const STAGE_TONE: Record<PatronStageCode, BadgeTone> = {
  PREPARING_SHIPMENT: 'sky',
  IN_TRANSIT: 'sky',
  READY_FOR_PICKUP: 'amber',
  CANCEL_REQUIRED: 'amber',
  ON_LOAN: 'primary',
  RETURNED: 'emerald',
  CANCELLED: 'stone',
  NOT_SUPPLIED: 'stone',
  PICKUP_EXPIRED: 'stone',
  LOST: 'rose',
}

/** 신청부터 반납까지 순조롭게 갈 때 거치는 단계. 진행 표시에 쓴다 */
export const MAIN_STEPS: { code: PatronStageCode; label: string }[] = [
  { code: 'PREPARING_SHIPMENT', label: '발송 준비 중' },
  { code: 'IN_TRANSIT', label: '배송 중' },
  { code: 'READY_FOR_PICKUP', label: '수령 대기' },
  { code: 'ON_LOAN', label: '대출 중' },
  { code: 'RETURNED', label: '반납 완료' },
]

/**
 * 진행 표시에서 지금 서 있는 칸. 진행 표시를 그리지 않는 단계면 null.
 * 취소 필요는 아직 책이 떠나지 않았으므로 첫 칸에 선다.
 */
export function mainStepIndexOf(code: PatronStageCode): number | null {
  if (code === 'CANCEL_REQUIRED') {
    return 0
  }
  const index = MAIN_STEPS.findIndex((step) => step.code === code)
  return index === -1 ? null : index
}
