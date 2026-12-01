import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useParams } from 'react-router'
import { BackLink } from '@/components/ui/BackLink'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Callout } from '@/components/ui/Callout'
import { EmptyState } from '@/components/ui/EmptyState'
import { isApiError } from '@/lib/api/client'
import type { StaffLoanRequestDetail } from '@/lib/api/types'
import { daysUntil, formatDateTime, formatDay, joinText } from '@/lib/format'
import { ActionDialog } from './ActionDialog'
import { fetchStaffRequest, staffRequestKeys } from './api'
import {
  ACTION_DONE_MESSAGE,
  ACTION_LABEL,
  ACTION_ORDER,
  ACTOR_TYPE_LABEL,
  DESTRUCTIVE_ACTIONS,
  DIRECTION_LABEL,
  historyNoteText,
  ITEM_STATUS_LABEL,
  PRIMARY_ACTIONS,
  RELATION_LABEL,
  type StaffAction,
  WAITING_HINT,
} from './labels'
import { STATUS_LABEL, STATUS_TONE } from './status'

/**
 * 사서가 보는 요청 한 건. 지금 할 수 있는 행동은 백엔드가 알려준 목록(availableActions)대로만 버튼을 그린다.
 * 누가 무엇을 할 수 있는지는 백엔드의 상태머신이 정하고, 화면은 그 규칙을 다시 만들지 않는다.
 */
export function StaffRequestDetailPage() {
  const params = useParams()
  const loanRequestId = Number(params.loanRequestId)
  // 다른 요청으로 넘어가면 열어 둔 대화상자와 완료 문구를 버리고 새로 시작한다
  return <RequestDetail key={loanRequestId} loanRequestId={loanRequestId} />
}

function RequestDetail({ loanRequestId }: { loanRequestId: number }) {
  const validId = Number.isSafeInteger(loanRequestId) && loanRequestId > 0
  const [action, setAction] = useState<StaffAction | null>(null)
  const [doneAction, setDoneAction] = useState<StaffAction | null>(null)

  const request = useQuery({
    queryKey: staffRequestKeys.detail(loanRequestId),
    queryFn: ({ signal }) => fetchStaffRequest(loanRequestId, signal),
    enabled: validId,
  })

  const back = <BackLink fallbackTo="/staff/requests" fallbackLabel="업무함" />

  if (!validId || (request.isError && isApiError(request.error) && request.error.code === 'LOAN_REQUEST_NOT_FOUND')) {
    return (
      <div className="max-w-5xl">
        {back}
        <EmptyState title="요청을 찾을 수 없습니다" description="없는 요청이거나 우리 도서관이 볼 수 없는 요청입니다." />
      </div>
    )
  }
  if (request.isPending) {
    return (
      <div className="max-w-5xl">
        {back}
        <div role="status" aria-label="요청을 불러오는 중입니다">
          <div className="h-8 w-72 animate-pulse rounded bg-stone-200/70" />
          <div className="mt-6 h-24 animate-pulse rounded-xl bg-stone-200/60" />
          <div className="mt-4 h-56 animate-pulse rounded-xl bg-stone-200/60" />
        </div>
      </div>
    )
  }
  if (request.isError) {
    return (
      <div className="max-w-5xl">
        {back}
        <EmptyState title="요청을 불러오지 못했습니다" description={request.error.message}>
          <Button onClick={() => request.refetch()}>다시 시도</Button>
        </EmptyState>
      </div>
    )
  }

  const data = request.data
  // 백엔드가 준 행동 가운데 화면이 아는 것만, 정해 둔 순서로 놓는다
  const actions = ACTION_ORDER.filter((candidate) => data.availableActions.includes(candidate))

  return (
    <div className="max-w-5xl">
      {back}
      <header>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-semibold tabular-nums">{data.requestNo}</h1>
          <Badge tone={STATUS_TONE[data.status] ?? 'stone'}>{STATUS_LABEL[data.status] ?? data.status}</Badge>
          <Badge tone="stone">우리 도서관: {RELATION_LABEL[data.relation] ?? data.relation}</Badge>
        </div>
        <p className="mt-1 text-sm text-ink-soft">
          {formatDateTime(data.requestedAt)} 신청 · {data.lendingLibrary.name} → {data.borrowingLibrary.name}
        </p>
      </header>

      {doneAction && (
        <div className="mt-4">
          <Callout tone="emerald" title={ACTION_DONE_MESSAGE[doneAction]} />
        </div>
      )}

      <section aria-label="할 수 있는 일" className="mt-4 rounded-xl border border-line bg-surface px-4 py-3.5">
        {actions.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {actions.map((candidate) => (
              <Button
                key={candidate}
                variant={PRIMARY_ACTIONS.has(candidate) ? 'primary' : 'secondary'}
                className={DESTRUCTIVE_ACTIONS.has(candidate) ? 'border-rose-200 text-rose-700 hover:bg-rose-50' : ''}
                onClick={() => {
                  setDoneAction(null)
                  setAction(candidate)
                }}
              >
                {ACTION_LABEL[candidate]}
              </Button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-ink-soft">
            지금 우리 도서관이 할 일은 없습니다. {WAITING_HINT[data.status] ?? ''}
          </p>
        )}
      </section>

      {data.cancellation && <CancellationCard request={data} />}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="책과 자료">
          <Row label="책">
            <p className="font-medium break-keep">{joinText([data.book.title, data.book.volume], ' ')}</p>
            <p className="text-ink-soft">
              {joinText([data.book.author, data.book.publisher, data.book.publishedYear]) || '저자 정보 없음'}
            </p>
          </Row>
          {data.book.isbn13 && <Row label="ISBN">{data.book.isbn13}</Row>}
          <Row label="등록번호">
            <span className="font-mono">{data.item.barcode}</span>
          </Row>
          <Row label="청구기호">{data.item.callNumber ?? '–'}</Row>
          <Row label="위치">{data.item.shelfLocation ?? '–'}</Row>
          <Row label="부록">
            {data.item.accessoryNote ? (
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">{data.item.accessoryNote}</span>
            ) : (
              '없음'
            )}
          </Row>
          <Row label="자료 상태">{ITEM_STATUS_LABEL[data.item.status] ?? data.item.status}</Row>
        </Card>

        <Card title="신청자와 일정">
          <Row label="신청자">
            {data.patron.name}
            {data.patron.masked && <span className="ml-1.5 text-xs text-ink-soft">요청관에만 이름이 다 보입니다</span>}
          </Row>
          {data.patron.cardNumber && (
            <Row label="회원번호">
              <span className="font-mono">{data.patron.cardNumber}</span>
            </Row>
          )}
          <Row label="제공관">{data.lendingLibrary.name}</Row>
          <Row label="요청관">{data.borrowingLibrary.name}</Row>
          <Row label="수령 기한">
            {data.pickupDueDate ? (
              <DueDate value={data.pickupDueDate} active={data.status === 'ARRIVED'} />
            ) : (
              <span className="text-ink-soft">도착하면 정해집니다</span>
            )}
          </Row>
          {data.loan && (
            <>
              <Row label="대출">{formatDateTime(data.loan.checkedOutAt)}</Row>
              <Row label="반납예정일">
                <DueDate value={data.loan.dueDate} active={data.status === 'ON_LOAN'} />
              </Row>
              <Row label="반납">
                {data.loan.returnedAt ? (
                  joinText([formatDateTime(data.loan.returnedAt), data.loan.returnedLibraryName])
                ) : (
                  <span className="text-ink-soft">아직 반납하지 않았습니다</span>
                )}
              </Row>
            </>
          )}
        </Card>
      </div>

      {data.shipments.length > 0 && (
        <div className="mt-4">
          <Card title="배송">
            <ul className="divide-y divide-line">
              {data.shipments.map((shipment) => (
                <li key={`${shipment.direction}-${shipment.shippedAt}`} className="py-2.5 first:pt-0 last:pb-0">
                  <p>
                    <span className="font-medium">{DIRECTION_LABEL[shipment.direction] ?? shipment.direction}</span>
                    <span className="ml-2">
                      {shipment.fromLibraryName} → {shipment.toLibraryName}
                    </span>
                  </p>
                  <p className="mt-0.5 text-ink-soft">
                    {formatDateTime(shipment.shippedAt)} 보냄 ·{' '}
                    {shipment.receivedAt ? `${formatDateTime(shipment.receivedAt)} 받음` : '가는 중'}
                    {shipment.trackingNo && <span> · 운송장 {shipment.trackingNo}</span>}
                  </p>
                  {shipment.conditionNote && <p className="mt-0.5 text-ink-soft">책 상태: {shipment.conditionNote}</p>}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      <div className="mt-4">
        <Card title="이력">
          <ol className="space-y-2.5">
            {data.history.map((row, index) => {
              const note = historyNoteText(row.note)
              return (
                <li key={`${row.occurredAt}-${index}`} className="grid grid-cols-[9.5rem_1fr] gap-3">
                  <span className="text-ink-soft tabular-nums">{formatDateTime(row.occurredAt)}</span>
                  <span>
                    <span className="font-medium">{ACTION_LABEL[row.action] ?? row.action}</span>
                    <span className="ml-1.5 text-ink-soft">{ACTOR_TYPE_LABEL[row.actorType] ?? row.actorType}</span>
                    <span className="ml-2 text-ink-soft">
                      {row.fromStatus ? `${STATUS_LABEL[row.fromStatus] ?? row.fromStatus} → ` : ''}
                      {STATUS_LABEL[row.toStatus] ?? row.toStatus}
                    </span>
                    {note && <span className="ml-2">· {note}</span>}
                  </span>
                </li>
              )
            })}
          </ol>
        </Card>
      </div>

      {action && (
        <ActionDialog
          // 행동이 바뀌면 입력을 처음부터 다시 받는다
          key={action}
          request={data}
          action={action}
          onClose={() => setAction(null)}
          onDone={(done) => {
            setAction(null)
            setDoneAction(done)
          }}
        />
      )}
    </div>
  )
}

/** 발송 불가 확인이나 취소의 사유. 도서관 간 메모는 사서에게만 보인다 */
function CancellationCard({ request }: { request: StaffLoanRequestDetail }) {
  const cancellation = request.cancellation!
  const pending = request.status === 'UNFULFILLABLE'
  return (
    <div className="mt-4">
      <Callout
        tone={pending ? 'amber' : 'stone'}
        title={`${pending ? '발송 불가 사유' : '취소 사유'}: ${cancellation.reasonName}`}
      >
        {cancellation.memo && <p>도서관 간 메모: {cancellation.memo}</p>}
        <p>{formatDateTime(cancellation.recordedAt)} 기록</p>
      </Callout>
    </div>
  )
}

/** 기한 날짜. 지금 그 기한이 살아 있는 상태에서 지났으면 빨갛게 알린다 */
function DueDate({ value, active }: { value: string; active: boolean }) {
  const overdue = active && daysUntil(value) < 0
  return (
    <span className={overdue ? 'font-medium text-rose-700' : ''}>
      {formatDay(value)}
      {overdue && ` · ${-daysUntil(value)}일 지남`}
    </span>
  )
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-surface px-4 py-3.5">
      <h2 className="font-semibold">{title}</h2>
      <div className="mt-2.5 text-sm">{children}</div>
    </section>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[5.5rem_1fr] gap-3 py-1">
      <span className="text-ink-soft">{label}</span>
      <div className="min-w-0">{children}</div>
    </div>
  )
}
