import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { isApiError } from '@/lib/api/client'
import type { BlockReason, Holding, RequestBlockReasonCode } from '@/lib/api/types'
import { bookTitle, joinText } from '@/lib/format'
import { bookKeys, fetchBook } from './api'
import { RequestDialog } from './RequestDialog'

/** 자료가 아니라 이용자 쪽 사정이라 어느 자료를 골라도 똑같이 걸리는 사유 */
const PATRON_SIDE_REASONS: ReadonlySet<RequestBlockReasonCode> = new Set([
  'PATRON_WITHDRAWN',
  'PATRON_SUSPENDED',
  'ACTIVE_LIMIT_REACHED',
  'SAME_BIB_IN_PROGRESS',
  'BORROWING_LIBRARY_NOT_PARTICIPATING',
])

/** 모든 자료에 똑같이 걸린 이용자 쪽 사유. 자료마다 되풀이하지 않고 위에서 한 번만 알린다 */
function sharedPatronReasons(holdings: Holding[]): BlockReason[] {
  if (holdings.length === 0) {
    return []
  }
  return holdings[0].blockReasons.filter(
    (reason) =>
      PATRON_SIDE_REASONS.has(reason.code) &&
      holdings.every((holding) => holding.blockReasons.some((other) => other.code === reason.code)),
  )
}

/** 책 상세. 이 책을 가진 도서관의 자료 가운데 하나를 골라 신청한다 */
export function BookDetailPage() {
  const params = useParams()
  const bibRecordId = Number(params.bibRecordId)
  const validId = Number.isSafeInteger(bibRecordId) && bibRecordId > 0
  const [selected, setSelected] = useState<Holding | null>(null)

  const book = useQuery({
    queryKey: bookKeys.detail(bibRecordId),
    queryFn: ({ signal }) => fetchBook(bibRecordId, signal),
    enabled: validId,
  })

  if (!validId || (book.isError && isApiError(book.error) && book.error.code === 'BOOK_NOT_FOUND')) {
    return (
      <div>
        <BackLink />
        <EmptyState title="책을 찾을 수 없습니다" description="주소가 바뀌었거나 없는 책입니다." />
      </div>
    )
  }
  if (book.isPending) {
    return (
      <div>
        <BackLink />
        <DetailSkeleton />
      </div>
    )
  }
  if (book.isError) {
    return (
      <div>
        <BackLink />
        <EmptyState title="책 정보를 불러오지 못했습니다" description={book.error.message}>
          <Button onClick={() => book.refetch()}>다시 시도</Button>
        </EmptyState>
      </div>
    )
  }

  const { holdings } = book.data
  const sharedReasons = sharedPatronReasons(holdings)
  const sharedCodes = new Set(sharedReasons.map((reason) => reason.code))
  const requestableCount = holdings.filter((holding) => holding.requestable).length

  return (
    <div>
      <BackLink />
      <header>
        <h1 className="text-xl font-semibold break-keep">{bookTitle(book.data)}</h1>
        <p className="mt-1 text-sm text-ink-soft">
          {joinText([book.data.author, book.data.publisher, book.data.publishedYear]) || '저자 정보 없음'}
        </p>
        {book.data.isbn13 && <p className="mt-0.5 text-xs text-ink-soft">ISBN {book.data.isbn13}</p>}
      </header>

      {sharedReasons.length > 0 && (
        <section role="status" className="mt-5 rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-800">
          <p className="font-medium">지금은 이 책을 신청할 수 없습니다</p>
          <ul className="mt-1 space-y-0.5">
            {sharedReasons.map((reason) => (
              <li key={reason.code}>{reason.message}</li>
            ))}
          </ul>
          {sharedCodes.has('SAME_BIB_IN_PROGRESS') && (
            <Link to="/requests" className="mt-2 inline-block font-medium underline underline-offset-2">
              내 신청 보기
            </Link>
          )}
        </section>
      )}

      <section className="mt-6">
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold">소장 자료 {holdings.length}권</h2>
          {holdings.length > 0 && <p className="text-sm text-ink-soft">신청 가능 {requestableCount}권</p>}
        </div>
        {holdings.length === 0 ? (
          <div className="mt-3">
            <EmptyState title="이 책을 가진 도서관이 없습니다" />
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {holdings.map((holding) => (
              <HoldingRow
                key={holding.itemId}
                holding={holding}
                reasons={holding.blockReasons.filter((reason) => !sharedCodes.has(reason.code))}
                onRequest={() => setSelected(holding)}
              />
            ))}
          </ul>
        )}
      </section>

      {selected && <RequestDialog book={book.data} holding={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}

interface HoldingRowProps {
  holding: Holding
  /** 이 자료에만 해당하는 불가 사유 */
  reasons: BlockReason[]
  onRequest: () => void
}

function HoldingRow({ holding, reasons, onRequest }: HoldingRowProps) {
  return (
    <li className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0">
        <p className={`font-medium ${holding.requestable ? '' : 'text-ink-soft'}`}>{holding.libraryName}</p>
        <p className="mt-0.5 text-sm text-ink-soft">
          {joinText([holding.callNumber, holding.shelfLocation]) || '청구기호 없음'}
        </p>
        {holding.accessoryNote && <p className="text-sm text-ink-soft">부록: {holding.accessoryNote}</p>}
        {reasons.map((reason) => (
          <p key={reason.code} className="mt-1 text-sm text-stone-500">
            {reason.message}
          </p>
        ))}
      </div>
      <div className="shrink-0">
        {holding.requestable ? (
          <Button onClick={onRequest} aria-label={`${holding.libraryName} 자료 신청`}>
            신청
          </Button>
        ) : (
          <Badge tone="stone">신청 불가</Badge>
        )}
      </div>
    </li>
  )
}

/** 검색 결과에서 왔으면 그 결과로 돌아가고, 주소로 바로 왔으면 책 찾기로 간다 */
function BackLink() {
  const navigate = useNavigate()
  const location = useLocation()
  const className = 'mb-4 inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink'
  if (location.key === 'default') {
    return (
      <Link to="/books" className={className}>
        <span aria-hidden="true">←</span> 책 찾기
      </Link>
    )
  }
  return (
    <button type="button" onClick={() => navigate(-1)} className={className}>
      <span aria-hidden="true">←</span> 뒤로
    </button>
  )
}

function DetailSkeleton() {
  return (
    <div role="status" aria-label="책 정보를 불러오는 중입니다">
      <div className="h-7 w-3/5 animate-pulse rounded bg-stone-200/70" />
      <div className="mt-2 h-4 w-2/5 animate-pulse rounded bg-stone-200/70" />
      <div className="mt-8 h-5 w-28 animate-pulse rounded bg-stone-200/70" />
      <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        {Array.from({ length: 3 }, (_, index) => (
          <li key={index} className="flex items-center justify-between gap-4 px-4 py-3.5">
            <div className="flex-1">
              <div className="h-5 w-1/3 animate-pulse rounded bg-stone-200/70" />
              <div className="mt-2 h-4 w-1/2 animate-pulse rounded bg-stone-200/70" />
            </div>
            <div className="h-10 w-16 animate-pulse rounded-lg bg-stone-200/70" />
          </li>
        ))}
      </ul>
    </div>
  )
}
