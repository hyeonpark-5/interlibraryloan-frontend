import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { ApiError, isApiError } from '@/lib/api/client'
import type { InspectionResult, LenderReasonCode, StaffLoanRequestDetail } from '@/lib/api/types'
import { bookTitle } from '@/lib/format'
import { performStaffAction, staffItemKeys, staffRequestKeys, type StaffActionBody } from './api'
import { ACTION_LABEL, DESTRUCTIVE_ACTIONS, INSPECTIONS, LENDER_REASONS, type StaffAction } from './labels'

const TRACKING_NO_MAX = 50
const TEXT_MAX = 500

interface ActionDialogProps {
  request: StaffLoanRequestDetail
  action: StaffAction
  onClose: () => void
  /** 행동이 끝났다. 대화상자는 부모가 닫는다 */
  onDone: (action: StaffAction) => void
}

/** 이 행동에서 어떤 입력을 받는지. 요청의 상태와 보는 사서의 관계에 따라 달라진다 */
interface Fields {
  /** 운송장 번호와 책 상태 메모 */
  shipment: boolean
  /** 제공관 사유 고르기 */
  reason: boolean
  /** 도서관 간 메모 */
  memo: boolean
  /** 부록 확인 */
  accessory: boolean
  /** 검수 결과 */
  inspection: boolean
  /** 분실 경위 */
  lostNote: boolean
}

function fieldsOf(action: StaffAction, request: StaffLoanRequestDetail): Fields {
  const lending = request.relation === 'LENDING_LIBRARIAN'
  // 발송 불가 확인 뒤의 취소는 그때 기록한 사유를 쓰므로 아무것도 받지 않는다
  const cancelBeforeShipping = action === 'CANCEL' && request.status === 'REQUESTED'
  const reason = action === 'MARK_UNFULFILLABLE' || (cancelBeforeShipping && lending)
  return {
    shipment: action === 'SHIP' || action === 'RETURN_SHIP',
    reason,
    memo: reason || cancelBeforeShipping,
    accessory: action === 'CHECK_IN' && request.item.accessoryNote !== null,
    inspection: action === 'COMPLETE' || (action === 'CHECK_IN' && lending),
    lostNote: action === 'REPORT_LOST',
  }
}

/** 행동이 무엇을 하는지, 하고 나면 어떻게 되는지 */
function descriptionOf(action: StaffAction, request: StaffLoanRequestDetail): string {
  switch (action) {
    case 'SHIP':
      return `책을 요청관(${request.borrowingLibrary.name})에 보냅니다. 운송장 번호와 책 상태는 적지 않아도 됩니다.`
    case 'MARK_UNFULFILLABLE':
      return '책을 보낼 수 없는 사유를 기록합니다. 요청은 바로 취소되지 않고 이용자의 취소를 기다립니다.'
    case 'RESUME':
      return '발송 불가로 확인했던 책을 다시 찾았을 때 씁니다. 이용자와 협의한 뒤 발송 대기로 되돌립니다.'
    case 'CANCEL':
      if (request.status === 'UNFULFILLABLE') {
        const recorded = request.cancellation ? `(${request.cancellation.reasonName})` : ''
        return `발송 불가로 확인하며 기록한 사유${recorded}로 요청을 취소합니다. 취소는 되돌릴 수 없습니다.`
      }
      return request.relation === 'LENDING_LIBRARIAN'
        ? '사유를 골라 요청을 바로 취소합니다. 취소는 되돌릴 수 없습니다.'
        : '이용자 취소로 처리합니다. 취소는 되돌릴 수 없습니다.'
    case 'ARRIVE':
      return '책을 받았으면 도착을 확인합니다. 이때 수령 기한이 정해집니다.'
    case 'CHECK_OUT':
      return '신청자 본인에게 책을 내줍니다. 이때 반납예정일이 정해집니다.'
    case 'EXPIRE_PICKUP':
      return '수령 기한이 지나도록 찾아가지 않은 요청을 미수령으로 바꿉니다. 그 뒤 책을 제공관으로 회송합니다.'
    case 'CHECK_IN':
      return request.relation === 'LENDING_LIBRARIAN'
        ? '제공관에서 반납받으면 그 자리에서 검수하고 요청을 끝냅니다.'
        : '책을 반납받습니다. 그 뒤 제공관으로 회송합니다.'
    case 'REPORT_LOST':
      return '대출 중인 책을 분실로 처리합니다. 요청이 끝나며 되돌릴 수 없습니다.'
    case 'RETURN_SHIP':
      return `책을 제공관(${request.lendingLibrary.name})에 돌려보냅니다. 운송장 번호와 책 상태는 적지 않아도 됩니다.`
    case 'COMPLETE':
      return '돌아온 책을 검수하고 요청을 끝냅니다.'
  }
}

/** 오류를 대화상자 안에 보여줄 문구로. 입력 오류는 항목별 안내까지 보여준다 */
function messagesOf(error: Error): string[] {
  if (!isApiError(error)) {
    return ['처리하지 못했습니다.']
  }
  if (error.code === 'INVALID_INPUT') {
    return [error.message, ...error.fieldErrors.map((fieldError) => fieldError.message)]
  }
  if (error.code === 'LOAN_REQUEST_INVALID_STATE') {
    return ['그 사이 요청의 상태가 바뀌었습니다. 닫고 바뀐 내용을 확인해 주세요.']
  }
  // 그 밖의 오류는 백엔드의 고정 안내 문구(title)가 읽기 쉽다. detail에는 내부 용어가 섞인다
  return [error.title ?? error.message]
}

/** 빈 칸은 보내지 않는다 */
function textOrUndefined(value: string): string | undefined {
  const trimmed = value.trim()
  return trimmed === '' ? undefined : trimmed
}

/**
 * 사서의 행동 한 가지를 확인받고 실행하는 대화상자.
 * 행동마다 필요한 입력만 보여주고, 끝나면 이 요청에 관한 목록·건수·상세를 모두 다시 읽게 한다.
 */
export function ActionDialog({ request, action, onClose, onDone }: ActionDialogProps) {
  const queryClient = useQueryClient()
  const formId = useId()
  const fields = fieldsOf(action, request)

  const [trackingNo, setTrackingNo] = useState('')
  const [conditionNote, setConditionNote] = useState('')
  const [reason, setReason] = useState<LenderReasonCode | null>(null)
  const [memo, setMemo] = useState('')
  const [accessoryConfirmed, setAccessoryConfirmed] = useState(false)
  const [inspection, setInspection] = useState<InspectionResult | null>(null)
  const [lostNote, setLostNote] = useState('')
  const [validation, setValidation] = useState<string | null>(null)

  const perform = useMutation<void, Error, StaffActionBody | undefined>({
    mutationFn: (body) => performStaffAction(request.loanRequestId, action, body),
    // 성공하든 거절되든 요청과 자료의 상태가 화면과 달라졌을 수 있다
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: staffItemKeys.all })
      return queryClient.invalidateQueries({ queryKey: staffRequestKeys.all })
    },
    onSuccess: () => onDone(action),
  })

  const memoRequired = LENDER_REASONS.find((candidate) => candidate.code === reason)?.memoRequired ?? false

  function validate(): string | null {
    if (fields.reason && reason === null) {
      return '사유를 골라 주세요.'
    }
    if (fields.memo && memoRequired && memo.trim() === '') {
      return '기타 사유는 메모를 적어야 합니다.'
    }
    if (fields.accessory && !accessoryConfirmed) {
      return '부록을 확인해야 반납받을 수 있습니다.'
    }
    if (fields.inspection && inspection === null) {
      return '검수 결과를 골라 주세요.'
    }
    if (action === 'CHECK_OUT' && request.patron.patronId === null) {
      return '받는 이용자 정보를 확인할 수 없습니다.'
    }
    return null
  }

  function bodyOf(): StaffActionBody | undefined {
    switch (action) {
      case 'SHIP':
      case 'RETURN_SHIP': {
        const body = { trackingNo: textOrUndefined(trackingNo), conditionNote: textOrUndefined(conditionNote) }
        return body.trackingNo || body.conditionNote ? body : undefined
      }
      case 'MARK_UNFULFILLABLE':
        return { reason: reason!, memo: textOrUndefined(memo) }
      case 'CANCEL':
        if (request.status === 'UNFULFILLABLE') {
          return undefined
        }
        return { reason: fields.reason ? reason! : 'PATRON_CANCEL', memo: textOrUndefined(memo) }
      case 'CHECK_OUT':
        return { receiverPatronId: request.patron.patronId! }
      case 'CHECK_IN': {
        if (!fields.accessory && !fields.inspection) {
          return undefined
        }
        return {
          accessoryConfirmed: fields.accessory ? accessoryConfirmed : undefined,
          inspection: fields.inspection ? inspection! : undefined,
        }
      }
      case 'REPORT_LOST': {
        const note = textOrUndefined(lostNote)
        return note ? { note } : undefined
      }
      case 'COMPLETE':
        return { inspection: inspection! }
      default:
        return undefined
    }
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const problem = validate()
    setValidation(problem)
    if (problem === null) {
      perform.mutate(bodyOf())
    }
  }

  function clearErrors() {
    setValidation(null)
    if (perform.isError) {
      perform.reset()
    }
  }

  const errors = validation ? [validation] : perform.isError ? messagesOf(perform.error) : []
  const stale =
    perform.isError && perform.error instanceof ApiError && perform.error.code === 'LOAN_REQUEST_INVALID_STATE'
  const destructive = DESTRUCTIVE_ACTIONS.has(action)

  return (
    <Dialog
      title={ACTION_LABEL[action]}
      onClose={onClose}
      dismissible={!perform.isPending}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={perform.isPending}>
            닫기
          </Button>
          {!stale && (
            <Button
              type="submit"
              form={formId}
              variant={destructive ? 'danger' : 'primary'}
              disabled={perform.isPending}
            >
              {perform.isPending ? '처리하는 중…' : ACTION_LABEL[action]}
            </Button>
          )}
        </>
      }
    >
      <form id={formId} onSubmit={submit} onChange={clearErrors} noValidate className="space-y-4 text-sm">
        <p className="text-ink-soft">{descriptionOf(action, request)}</p>

        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg bg-stone-50 px-3 py-2.5">
          <dt className="text-ink-soft">책</dt>
          <dd className="font-medium">{bookTitle(request.book)}</dd>
          <dt className="text-ink-soft">등록번호</dt>
          <dd className="font-mono">{request.item.barcode}</dd>
          {action === 'CHECK_OUT' && (
            <>
              <dt className="text-ink-soft">받는 사람</dt>
              <dd>
                {request.patron.name}
                {request.patron.cardNumber && <span className="text-ink-soft"> · {request.patron.cardNumber}</span>}
              </dd>
            </>
          )}
        </dl>

        {action === 'CHECK_OUT' && request.item.accessoryNote && (
          <p className="rounded-lg bg-amber-100 px-3 py-2 text-amber-800">
            부록({request.item.accessoryNote})을 함께 내주세요. 반납할 때 부록도 같이 받아야 합니다.
          </p>
        )}

        {fields.shipment && (
          <>
            <label className="block">
              <span className="font-medium">운송장 번호</span>
              <span className="ml-1 text-ink-soft">선택</span>
              <input
                value={trackingNo}
                onChange={(event) => setTrackingNo(event.target.value)}
                maxLength={TRACKING_NO_MAX}
                autoComplete="off"
                className="mt-1.5 h-10 w-full rounded-lg border border-line bg-surface px-3"
              />
            </label>
            <label className="block">
              <span className="font-medium">보낼 때의 책 상태</span>
              <span className="ml-1 text-ink-soft">선택</span>
              <textarea
                value={conditionNote}
                onChange={(event) => setConditionNote(event.target.value)}
                maxLength={TEXT_MAX}
                rows={2}
                placeholder="표지 모서리 닳음, 30쪽 밑줄"
                className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 placeholder:text-stone-400"
              />
            </label>
          </>
        )}

        {fields.reason && (
          <fieldset>
            <legend className="font-medium">사유</legend>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {LENDER_REASONS.map((candidate) => (
                <label
                  key={candidate.code}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2 has-checked:border-primary-600 has-checked:bg-primary-50"
                >
                  <input
                    type="radio"
                    name="reason"
                    value={candidate.code}
                    checked={reason === candidate.code}
                    onChange={() => setReason(candidate.code)}
                    className="accent-primary-700"
                  />
                  {candidate.label}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {fields.memo && (
          <label className="block">
            <span className="font-medium">도서관 간 메모</span>
            <span className="ml-1 text-ink-soft">{memoRequired ? '필수' : '선택'}</span>
            <textarea
              value={memo}
              onChange={(event) => setMemo(event.target.value)}
              maxLength={TEXT_MAX}
              rows={2}
              className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2"
            />
            <span className="mt-1 block text-xs text-ink-soft">사서끼리만 봅니다. 이용자에게는 보이지 않습니다.</span>
          </label>
        )}

        {fields.accessory && (
          <label className="flex cursor-pointer items-start gap-2 rounded-lg bg-amber-100 px-3 py-2.5 text-amber-800">
            <input
              type="checkbox"
              checked={accessoryConfirmed}
              onChange={(event) => setAccessoryConfirmed(event.target.checked)}
              className="mt-0.5 accent-primary-700"
            />
            <span>부록({request.item.accessoryNote})이 함께 돌아온 것을 확인했습니다.</span>
          </label>
        )}

        {fields.inspection && (
          <fieldset>
            <legend className="font-medium">검수 결과</legend>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {INSPECTIONS.map((candidate) => (
                <label
                  key={candidate.code}
                  className="cursor-pointer rounded-lg border border-line px-3 py-2 has-checked:border-primary-600 has-checked:bg-primary-50"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="inspection"
                      value={candidate.code}
                      checked={inspection === candidate.code}
                      onChange={() => setInspection(candidate.code)}
                      className="accent-primary-700"
                    />
                    {candidate.label}
                  </span>
                  <span className="mt-0.5 block pl-5 text-xs text-ink-soft">{candidate.hint}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {fields.lostNote && (
          <label className="block">
            <span className="font-medium">분실 경위</span>
            <span className="ml-1 text-ink-soft">선택</span>
            <textarea
              value={lostNote}
              onChange={(event) => setLostNote(event.target.value)}
              maxLength={TEXT_MAX}
              rows={2}
              className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2"
            />
          </label>
        )}

        {errors.length > 0 && (
          <div role="alert" className="rounded-lg bg-rose-100 px-3 py-2 text-rose-800">
            {errors.map((message) => (
              <p key={message}>{message}</p>
            ))}
          </div>
        )}
      </form>
    </Dialog>
  )
}
