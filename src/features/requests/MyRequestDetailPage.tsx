import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useParams } from 'react-router'
import { BackLink } from '@/components/ui/BackLink'
import { Badge, type BadgeTone } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Callout } from '@/components/ui/Callout'
import { Dialog } from '@/components/ui/Dialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { bookKeys } from '@/features/books/api'
import { isApiError } from '@/lib/api/client'
import type { PatronLoanRequestDetail } from '@/lib/api/types'
import { bookTitle, daysUntil, formatDay, formatFullDate, joinText, remainingLabel } from '@/lib/format'
import { cancelMyRequest, fetchMyRequest, patronRequestKeys } from './api'
import { MAIN_STEPS, mainStepIndexOf, STAGE_TONE } from './stage'

/** 내 신청 한 건. 지금 어디까지 왔는지와 이용자가 할 일을 보여주고, 발송 전이면 취소할 수 있다 */
export function MyRequestDetailPage() {
  const params = useParams()
  const loanRequestId = Number(params.loanRequestId)
  const validId = Number.isSafeInteger(loanRequestId) && loanRequestId > 0
  const [cancelling, setCancelling] = useState(false)

  const request = useQuery({
    queryKey: patronRequestKeys.detail(loanRequestId),
    queryFn: ({ signal }) => fetchMyRequest(loanRequestId, signal),
    enabled: validId,
  })

  const back = <BackLink fallbackTo="/requests" fallbackLabel="내 신청" />

  if (!validId || (request.isError && isApiError(request.error) && request.error.code === 'LOAN_REQUEST_NOT_FOUND')) {
    return (
      <div>
        {back}
        <EmptyState title="신청을 찾을 수 없습니다" description="주소가 바뀌었거나 없는 신청입니다." />
      </div>
    )
  }
  if (request.isPending) {
    return (
      <div>
        {back}
        <DetailSkeleton />
      </div>
    )
  }
  if (request.isError) {
    return (
      <div>
        {back}
        <EmptyState title="신청 내용을 불러오지 못했습니다" description={request.error.message}>
          <Button onClick={() => request.refetch()}>다시 시도</Button>
        </EmptyState>
      </div>
    )
  }

  const data = request.data
  const guide = guideOf(data)
  const stepIndex = mainStepIndexOf(data.stage.code)

  return (
    <div>
      {back}
      <header>
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-xl font-semibold break-keep">{bookTitle(data.book)}</h1>
          <div className="shrink-0 pt-1">
            <Badge tone={STAGE_TONE[data.stage.code] ?? 'stone'}>{data.stage.label}</Badge>
          </div>
        </div>
        <p className="mt-1 text-sm text-ink-soft">
          {joinText([data.book.author, data.book.publisher, data.book.publishedYear]) || '저자 정보 없음'}
        </p>
      </header>

      <div className="mt-5">
        <Callout tone={guide.tone} title={guide.title}>
          {guide.body}
        </Callout>
      </div>

      {stepIndex !== null && (
        <section className="mt-6">
          <h2 className="font-semibold">진행 상황</h2>
          <ProgressSteps currentIndex={stepIndex} finished={data.stage.code === 'RETURNED'} />
        </section>
      )}

      <section className="mt-6">
        <h2 className="font-semibold">신청 정보</h2>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-xl border border-line bg-surface px-4 py-3.5 text-sm">
          <dt className="text-ink-soft">요청 번호</dt>
          <dd>{data.requestNo}</dd>
          <dt className="text-ink-soft">보내는 도서관</dt>
          <dd>{data.lendingLibraryName}</dd>
          <dt className="text-ink-soft">받는 도서관</dt>
          <dd>{data.pickupLibraryName}</dd>
          <dt className="text-ink-soft">신청일</dt>
          <dd>{formatFullDate(data.requestedAt)}</dd>
          {data.pickupDueDate && (
            <>
              <dt className="text-ink-soft">수령 기한</dt>
              <dd>{formatDay(data.pickupDueDate)}</dd>
            </>
          )}
          {data.dueDate && (
            <>
              <dt className="text-ink-soft">반납예정일</dt>
              <dd>{formatDay(data.dueDate)}</dd>
            </>
          )}
        </dl>
      </section>

      {data.cancellable && (
        <section className="mt-6 flex items-center justify-between gap-4 border-t border-line pt-5">
          <p className="text-sm text-ink-soft">도서관이 책을 보내기 전까지 취소할 수 있습니다.</p>
          <Button variant="secondary" className="shrink-0" onClick={() => setCancelling(true)}>
            신청 취소
          </Button>
        </section>
      )}

      {cancelling && <CancelDialog loanRequestId={data.loanRequestId} onClose={() => setCancelling(false)} />}
    </div>
  )
}

interface Guide {
  tone: BadgeTone
  title: string
  body?: string
}

/** 단계마다 이용자에게 건넬 안내. 지금 무슨 일이 일어나고 있고 무엇을 하면 되는지 */
function guideOf(request: PatronLoanRequestDetail): Guide {
  const tone = STAGE_TONE[request.stage.code] ?? 'stone'
  const { lendingLibraryName: lending, pickupLibraryName: pickup, pickupDueDate, dueDate } = request

  switch (request.stage.code) {
    case 'PREPARING_SHIPMENT':
      return { tone, title: '발송 준비 중입니다', body: `${lending}에서 책을 준비하고 있습니다.` }
    case 'CANCEL_REQUIRED':
      return {
        tone,
        title: '신청을 취소해 주세요',
        body: request.notice ?? '보내는 도서관에서 책을 보낼 수 없다고 확인했습니다.',
      }
    case 'IN_TRANSIT':
      return { tone, title: '책이 오고 있습니다', body: `${pickup}에 도착하면 수령 기한이 여기에 표시됩니다.` }
    case 'READY_FOR_PICKUP':
      return pickupDueDate
        ? {
            tone,
            title: `${formatDay(pickupDueDate)}까지 찾아가세요`,
            body: `${pickup}에 책이 도착했습니다. ${remainingLabel(pickupDueDate)}.`,
          }
        : { tone, title: '책이 도착했습니다', body: `${pickup}에서 찾아가세요.` }
    case 'ON_LOAN':
      if (dueDate && daysUntil(dueDate) < 0) {
        return {
          tone: 'rose',
          title: '반납예정일이 지났습니다',
          body: `${formatDay(dueDate)}까지였습니다. 상호대차 참여 도서관 어디서나 반납할 수 있습니다.`,
        }
      }
      return dueDate
        ? {
            tone,
            title: `${formatDay(dueDate)}까지 반납해 주세요`,
            body: `${remainingLabel(dueDate)}. 상호대차 참여 도서관 어디서나 반납할 수 있습니다.`,
          }
        : { tone, title: '대출 중입니다', body: '상호대차 참여 도서관 어디서나 반납할 수 있습니다.' }
    case 'RETURNED':
      return { tone, title: '반납했습니다' }
    case 'CANCELLED':
    case 'NOT_SUPPLIED':
      return { tone, title: request.stage.label, body: request.notice ?? undefined }
    case 'PICKUP_EXPIRED':
      return { tone, title: '수령 기한이 지났습니다', body: '기한 안에 찾아가지 않아 이 신청은 끝났습니다.' }
    case 'LOST':
      return { tone, title: '분실로 처리되었습니다', body: `자세한 내용은 ${pickup}에 문의해 주세요.` }
    default:
      // 백엔드에 단계가 새로 생겨도 화면이 깨지지 않게 문구를 그대로 보여준다
      return { tone, title: request.stage.label, body: request.notice ?? undefined }
  }
}

interface ProgressStepsProps {
  /** 지금 서 있는 칸 */
  currentIndex: number
  /** 마지막 칸까지 끝났는가 */
  finished: boolean
}

function ProgressSteps({ currentIndex, finished }: ProgressStepsProps) {
  return (
    <ol className="mt-3 rounded-xl border border-line bg-surface px-4 py-3.5">
      {MAIN_STEPS.map((step, index) => {
        const done = index < currentIndex || finished
        const current = index === currentIndex && !finished
        const last = index === MAIN_STEPS.length - 1
        return (
          <li key={step.code} aria-current={current ? 'step' : undefined} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                aria-hidden="true"
                className={`flex size-5 items-center justify-center rounded-full text-xs ${
                  done
                    ? 'bg-primary-700 text-white'
                    : current
                      ? 'border-2 border-primary-700 bg-primary-50'
                      : 'border border-stone-300 bg-surface'
                }`}
              >
                {done ? '✓' : current ? <span className="size-2 rounded-full bg-primary-700" /> : null}
              </span>
              {!last && <span className={`w-px flex-1 ${done ? 'bg-primary-700' : 'bg-stone-200'}`} />}
            </div>
            <p
              className={`text-sm leading-5 ${last ? '' : 'pb-4'} ${
                current ? 'font-medium text-primary-800' : done ? 'text-ink' : 'text-stone-400'
              }`}
            >
              {step.label}
              <span className="sr-only">{done ? ' (끝남)' : current ? ' (지금)' : ' (아직)'}</span>
            </p>
          </li>
        )
      })}
    </ol>
  )
}

interface CancelDialogProps {
  loanRequestId: number
  onClose: () => void
}

function CancelDialog({ loanRequestId, onClose }: CancelDialogProps) {
  const queryClient = useQueryClient()
  const cancel = useMutation({
    mutationFn: () => cancelMyRequest(loanRequestId),
    // 취소되든 거절되든 신청 상태와 책의 신청 가능 여부가 달라졌을 수 있다
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: patronRequestKeys.all })
      void queryClient.invalidateQueries({ queryKey: bookKeys.all })
    },
    onSuccess: onClose,
  })

  if (cancel.isError) {
    const stateChanged = isApiError(cancel.error) && cancel.error.code === 'LOAN_REQUEST_INVALID_STATE'
    return (
      <Dialog title="취소하지 못했습니다" onClose={onClose} footer={<Button onClick={onClose}>닫기</Button>}>
        <p className="text-sm">
          {stateChanged ? '지금은 취소할 수 없습니다. 도서관이 이미 책을 보냈을 수 있습니다.' : cancel.error.message}
        </p>
      </Dialog>
    )
  }

  return (
    <Dialog
      title="신청을 취소할까요?"
      onClose={onClose}
      dismissible={!cancel.isPending}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={cancel.isPending}>
            돌아가기
          </Button>
          <Button variant="danger" onClick={() => cancel.mutate()} disabled={cancel.isPending}>
            {cancel.isPending ? '취소하는 중…' : '신청 취소'}
          </Button>
        </>
      }
    >
      <p className="text-sm text-ink-soft">취소한 신청은 되돌릴 수 없습니다. 다시 빌리려면 새로 신청해야 합니다.</p>
    </Dialog>
  )
}

function DetailSkeleton() {
  return (
    <div role="status" aria-label="신청 내용을 불러오는 중입니다">
      <div className="h-7 w-3/5 animate-pulse rounded bg-stone-200/70" />
      <div className="mt-2 h-4 w-2/5 animate-pulse rounded bg-stone-200/70" />
      <div className="mt-5 h-16 animate-pulse rounded-xl bg-stone-200/70" />
      <div className="mt-6 h-40 animate-pulse rounded-xl bg-stone-200/70" />
    </div>
  )
}
