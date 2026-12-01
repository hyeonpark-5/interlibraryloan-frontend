import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Pagination } from '@/components/ui/Pagination'
import type { PatronLoanRequestSummary, PatronRequestScope } from '@/lib/api/types'
import { daysUntil, formatDay, formatFullDate, joinText, remainingLabel } from '@/lib/format'
import { fetchMyRequests, patronRequestKeys } from './api'
import { STAGE_TONE } from './stage'

const PAGE_SIZE = 20

const TABS: { scope: PatronRequestScope; param: string | null; label: string }[] = [
  { scope: 'ACTIVE', param: null, label: '진행 중' },
  { scope: 'PAST', param: 'past', label: '지난 신청' },
]

function pageIndexOf(raw: string | null): number {
  const page = Number(raw)
  return Number.isSafeInteger(page) && page >= 1 ? page - 1 : 0
}

/** 내 신청 목록. 진행 중인 것과 지난 것을 나눠 보여준다 */
export function MyRequestsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = TABS.find((candidate) => candidate.param === searchParams.get('scope')) ?? TABS[0]
  const page = pageIndexOf(searchParams.get('page'))

  const requests = useQuery({
    queryKey: patronRequestKeys.list(tab.scope, page, PAGE_SIZE),
    queryFn: ({ signal }) => fetchMyRequests({ scope: tab.scope, page, size: PAGE_SIZE }, signal),
    placeholderData: keepPreviousData,
  })

  function paramsOf(param: string | null, nextPage = 0): Record<string, string> {
    return {
      ...(param ? { scope: param } : {}),
      ...(nextPage > 0 ? { page: String(nextPage + 1) } : {}),
    }
  }

  return (
    <div>
      <h1 className="text-xl font-semibold">내 신청</h1>

      <div role="tablist" aria-label="신청 범위" className="mt-4 inline-flex rounded-lg bg-stone-200/70 p-1 text-sm">
        {TABS.map((candidate) => {
          const selected = candidate.scope === tab.scope
          return (
            <button
              key={candidate.scope}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setSearchParams(paramsOf(candidate.param))}
              className={`rounded-md px-4 py-1.5 transition-colors ${
                selected ? 'bg-surface font-medium text-primary-800 shadow-sm' : 'text-ink-soft hover:text-ink'
              }`}
            >
              {candidate.label}
            </button>
          )
        })}
      </div>

      <div className="mt-4">
        {requests.isPending ? (
          <ListSkeleton />
        ) : requests.isError ? (
          <EmptyState title="신청 목록을 불러오지 못했습니다" description={requests.error.message}>
            <Button onClick={() => requests.refetch()}>다시 시도</Button>
          </EmptyState>
        ) : requests.data.totalElements === 0 ? (
          tab.scope === 'ACTIVE' ? (
            <EmptyState title="진행 중인 신청이 없습니다" description="다른 도서관의 책을 찾아 신청해 보세요.">
              <Link
                to="/books"
                className="inline-flex h-10 items-center justify-center rounded-lg bg-primary-700 px-4 text-sm font-medium text-white transition-colors hover:bg-primary-800"
              >
                책 찾기
              </Link>
            </EmptyState>
          ) : (
            <EmptyState title="지난 신청이 없습니다" />
          )
        ) : (
          <section aria-busy={requests.isPlaceholderData} className={requests.isPlaceholderData ? 'opacity-60' : ''}>
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
              {requests.data.items.map((request) => (
                <RequestRow key={request.loanRequestId} request={request} />
              ))}
            </ul>
            <Pagination
              page={requests.data.page}
              totalPages={requests.data.totalPages}
              onChange={(next) => {
                setSearchParams(paramsOf(tab.param, next))
                window.scrollTo({ top: 0 })
              }}
            />
          </section>
        )}
      </div>
    </div>
  )
}

/** 지금 이용자가 챙겨야 할 기한. 없으면 null */
function deadlineOf(request: PatronLoanRequestSummary): { text: string; overdue: boolean } | null {
  if (request.pickupDueDate) {
    return {
      text: `${formatDay(request.pickupDueDate)}까지 수령 · ${remainingLabel(request.pickupDueDate)}`,
      overdue: daysUntil(request.pickupDueDate) < 0,
    }
  }
  if (request.dueDate) {
    return {
      text: `${formatDay(request.dueDate)}까지 반납 · ${remainingLabel(request.dueDate)}`,
      overdue: daysUntil(request.dueDate) < 0,
    }
  }
  return null
}

function RequestRow({ request }: { request: PatronLoanRequestSummary }) {
  const deadline = deadlineOf(request)
  return (
    <li>
      <Link
        to={`/requests/${request.loanRequestId}`}
        className="flex items-start justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-primary-50/60"
      >
        <div className="min-w-0">
          <p className="font-medium break-keep">{request.title}</p>
          <p className="mt-0.5 text-sm text-ink-soft">
            {joinText([request.lendingLibraryName, `${formatFullDate(request.requestedAt)} 신청`])}
          </p>
          {deadline && (
            <p className={`mt-1 text-sm font-medium ${deadline.overdue ? 'text-rose-700' : 'text-ink'}`}>
              {deadline.text}
            </p>
          )}
        </div>
        <div className="shrink-0 pt-0.5">
          <Badge tone={STAGE_TONE[request.stage.code] ?? 'stone'}>{request.stage.label}</Badge>
        </div>
      </Link>
    </li>
  )
}

function ListSkeleton() {
  return (
    <ul
      role="status"
      aria-label="신청 목록을 불러오는 중입니다"
      className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface"
    >
      {Array.from({ length: 4 }, (_, index) => (
        <li key={index} className="flex items-start justify-between gap-4 px-4 py-3.5">
          <div className="flex-1">
            <div className="h-5 w-2/5 animate-pulse rounded bg-stone-200/70" />
            <div className="mt-2 h-4 w-3/5 animate-pulse rounded bg-stone-200/70" />
          </div>
          <div className="h-5 w-20 animate-pulse rounded-full bg-stone-200/70" />
        </li>
      ))}
    </ul>
  )
}
