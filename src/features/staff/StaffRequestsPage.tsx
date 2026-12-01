import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Pagination } from '@/components/ui/Pagination'
import type { LoanRequestStatus, StaffLoanRequestSummary, StaffRequestSide } from '@/lib/api/types'
import { daysUntil, formatShortDate } from '@/lib/format'
import { fetchStaffRequests, staffRequestKeys, type StaffRequestsParams } from './api'
import { SIDE_LABEL, STATUS_LABEL, STATUS_ORDER, STATUS_TONE } from './status'

const PAGE_SIZE = 20

const SIDES: { side: StaffRequestSide; param: string }[] = [
  { side: 'LENDING', param: 'lending' },
  { side: 'BORROWING', param: 'borrowing' },
  { side: 'RETURNED_HERE', param: 'returned' },
]

/** 사서가 지금 처리할 일. 누르면 그 조건의 목록이 열린다 */
const TODOS: { label: string; hint: string; side: StaffRequestSide; status?: LoanRequestStatus }[] = [
  { label: '보낼 것', hint: '발송 대기', side: 'LENDING', status: 'REQUESTED' },
  { label: '도착 확인', hint: '오는 중인 책', side: 'BORROWING', status: 'SHIPPED' },
  { label: '대출 대기', hint: '도착해서 수령 대기', side: 'BORROWING', status: 'ARRIVED' },
  { label: '회송할 것', hint: '반납된 책', side: 'BORROWING', status: 'RETURNED' },
  { label: '미수령 회송', hint: '찾아가지 않은 책', side: 'BORROWING', status: 'UNCLAIMED' },
  { label: '타관 책 회송', hint: '우리가 반납받은 책', side: 'RETURNED_HERE' },
  { label: '검수할 것', hint: '돌아오는 중인 책', side: 'LENDING', status: 'RETURN_SHIPPED' },
]

function pageIndexOf(raw: string | null): number {
  const page = Number(raw)
  return Number.isSafeInteger(page) && page >= 1 ? page - 1 : 0
}

function isStatus(raw: string | null): raw is LoanRequestStatus {
  return raw !== null && (STATUS_ORDER as string[]).includes(raw)
}

interface ListTarget {
  side?: StaffRequestSide
  status?: LoanRequestStatus
  requestNo?: string
  page?: number
}

/** 할 일이 하나도 없을 때 여는 목록 */
const ALL_LENDING: ListTarget = { side: 'LENDING' }

/** 보여줄 목록을 주소의 쿼리 값으로 */
function searchParamsOf(next: ListTarget): Record<string, string> {
  const result: Record<string, string> = {}
  if (next.requestNo) {
    result.requestNo = next.requestNo
  } else {
    const nextSide = next.side ?? 'LENDING'
    result.side = SIDES.find((candidate) => candidate.side === nextSide)!.param
    if (next.status && nextSide !== 'RETURNED_HERE') {
      result.status = next.status
    }
  }
  if (next.page) {
    result.page = String(next.page + 1)
  }
  return result
}

/** 할 일 카드마다의 건수. 목록 API를 한 건만 불러 전체 건수를 읽는다 */
function useTodoCounts() {
  return useQueries({
    queries: TODOS.map((todo) => {
      const params: StaffRequestsParams = { side: todo.side, status: todo.status, page: 0, size: 1 }
      return {
        queryKey: staffRequestKeys.list(params),
        queryFn: ({ signal }: { signal: AbortSignal }) => fetchStaffRequests(params, signal),
      }
    }),
  })
}

/**
 * 업무함. 우리 도서관이 관여한 요청을 어느 쪽인지와 상태로 걸러 본다.
 * 조건을 주소에 둬서 새로 고침과 뒤로 가기에도 보던 목록이 그대로다.
 * 조건 없이 들어오면(메뉴의 업무함) 할 일이 남은 첫 카드를 열어, 빈 목록부터 보여주지 않는다.
 */
export function StaffRequestsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const side = (SIDES.find((candidate) => candidate.param === searchParams.get('side')) ?? SIDES[0]).side
  const rawStatus = searchParams.get('status')
  // 반납받은 타관 책은 모두 반납됨 상태라 상태로 거르지 않는다
  const status = side !== 'RETURNED_HERE' && isStatus(rawStatus) ? rawStatus : undefined
  const requestNo = (searchParams.get('requestNo') ?? '').trim()
  const page = pageIndexOf(searchParams.get('page'))

  const todoCounts = useTodoCounts()
  const counts = todoCounts.map((query) => query.data?.totalElements)
  const explicit = searchParams.has('side') || searchParams.has('requestNo')
  const countsSettled = todoCounts.every((query) => !query.isPending)
  // 조건이 주소에 정해질 때까지는 아무 목록도 열지 않는다
  const choosingDefault = !explicit
  // 할 일이 남은 첫 카드. 다 비었으면 보내는 요청 전체를 보여준다
  const defaultTarget: ListTarget | null =
    !explicit && countsSettled ? (TODOS.find((_, index) => (counts[index] ?? 0) > 0) ?? ALL_LENDING) : null

  useEffect(() => {
    if (defaultTarget) {
      // 조건을 주소에 박아 둔다. 그래야 나중에 건수가 바뀌어도 보던 목록이 저절로 바뀌지 않고,
      // 뒤로 가기를 눌러도 조건 없는 주소로 돌아와 다시 이리로 튕기지 않는다
      setSearchParams(searchParamsOf({ side: defaultTarget.side, status: defaultTarget.status }), { replace: true })
    }
  }, [defaultTarget, setSearchParams])

  const params: StaffRequestsParams = requestNo
    ? { requestNo, page, size: PAGE_SIZE }
    : { side, status, page, size: PAGE_SIZE }

  const requests = useQuery({
    queryKey: staffRequestKeys.list(params),
    queryFn: ({ signal }) => fetchStaffRequests(params, signal),
    enabled: !choosingDefault,
    placeholderData: keepPreviousData,
  })

  function show(next: ListTarget) {
    setSearchParams(searchParamsOf(next))
  }

  return (
    <div>
      <h1 className="text-xl font-semibold">업무함</h1>

      <TodoCards
        counts={counts}
        activeSide={requestNo || choosingDefault ? null : side}
        activeStatus={status}
        onSelect={(todo) => show({ side: todo.side, status: todo.status })}
      />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div role="tablist" aria-label="어느 쪽 요청인지" className="inline-flex rounded-lg bg-stone-200/70 p-1 text-sm">
            {SIDES.map((candidate) => {
              const selected = !requestNo && candidate.side === side
              return (
                <button
                  key={candidate.side}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => show({ side: candidate.side })}
                  className={`rounded-md px-3.5 py-1.5 transition-colors ${
                    selected ? 'bg-surface font-medium text-primary-800 shadow-sm' : 'text-ink-soft hover:text-ink'
                  }`}
                >
                  {SIDE_LABEL[candidate.side]}
                </button>
              )
            })}
          </div>
          {!requestNo && side !== 'RETURNED_HERE' && (
            <select
              aria-label="상태"
              value={status ?? ''}
              onChange={(event) => show({ side, status: (event.target.value || undefined) as LoanRequestStatus | undefined })}
              className="h-9 rounded-lg border border-line bg-surface px-2.5 text-sm"
            >
              <option value="">모든 상태</option>
              {STATUS_ORDER.map((option) => (
                <option key={option} value={option}>
                  {STATUS_LABEL[option]}
                </option>
              ))}
            </select>
          )}
        </div>
        {/* 주소의 요청 번호가 바뀌면 입력칸도 그 값으로 다시 시작한다 */}
        <RequestNoForm key={requestNo} initial={requestNo} onSearch={(next) => show({ requestNo: next })} />
      </div>

      {requestNo && (
        <p className="mt-3 text-sm text-ink-soft">
          요청 번호 <span className="font-medium text-ink">{requestNo}</span> 검색 결과
          <button
            type="button"
            onClick={() => show({ side })}
            className="ml-2 underline underline-offset-2 hover:text-ink"
          >
            검색 지우기
          </button>
        </p>
      )}

      <div className="mt-3">
        {requests.isPending ? (
          <div
            role="status"
            aria-label="요청 목록을 불러오는 중입니다"
            className="h-64 animate-pulse rounded-xl bg-stone-200/60"
          />
        ) : requests.isError ? (
          <EmptyState title="요청 목록을 불러오지 못했습니다" description={requests.error.message}>
            <Button onClick={() => requests.refetch()}>다시 시도</Button>
          </EmptyState>
        ) : requests.data.totalElements === 0 ? (
          <EmptyState
            title={requestNo ? '그 번호의 요청이 없습니다' : '해당하는 요청이 없습니다'}
            description={
              requestNo
                ? '번호를 다시 확인해 주세요. 예) LR-20261201-000001'
                : '위의 할 일 카드에서 처리할 요청이 남은 곳을 확인할 수 있습니다.'
            }
          />
        ) : (
          <section aria-busy={requests.isPlaceholderData} className={requests.isPlaceholderData ? 'opacity-60' : ''}>
            <p className="text-sm text-ink-soft">
              {requests.data.totalElements}건 · 먼저 들어온 것부터
            </p>
            <RequestTable rows={requests.data.items} />
            <Pagination
              page={requests.data.page}
              totalPages={requests.data.totalPages}
              onChange={(next) => {
                show(requestNo ? { requestNo, page: next } : { side, status, page: next })
                window.scrollTo({ top: 0 })
              }}
            />
          </section>
        )}
      </div>
    </div>
  )
}

interface TodoCardsProps {
  /** 카드마다의 건수. 아직 모르면 undefined */
  counts: (number | undefined)[]
  /** 지금 보고 있는 쪽. 요청 번호로 찾는 중이거나 아직 고르는 중이면 null */
  activeSide: StaffRequestSide | null
  activeStatus: LoanRequestStatus | undefined
  onSelect: (todo: (typeof TODOS)[number]) => void
}

/** 할 일 바로가기 */
function TodoCards({ counts, activeSide, activeStatus, onSelect }: TodoCardsProps) {
  return (
    <section aria-label="할 일" className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
      {TODOS.map((todo, index) => {
        const count = counts[index]
        const active = todo.side === activeSide && todo.status === activeStatus
        return (
          <button
            key={todo.label}
            type="button"
            onClick={() => onSelect(todo)}
            aria-pressed={active}
            className={`rounded-xl border px-3.5 py-3 text-left transition-colors ${
              active ? 'border-primary-600 bg-primary-50' : 'border-line bg-surface hover:border-primary-300'
            }`}
          >
            <p className="text-sm font-medium">{todo.label}</p>
            <p
              className={`mt-1 text-2xl font-semibold tabular-nums ${count ? 'text-primary-800' : 'text-stone-300'}`}
            >
              {count ?? '–'}
            </p>
            <p className="mt-0.5 truncate text-xs text-ink-soft">{todo.hint}</p>
          </button>
        )
      })}
    </section>
  )
}

interface RequestNoFormProps {
  initial: string
  onSearch: (requestNo: string) => void
}

function RequestNoForm({ initial, onSearch }: RequestNoFormProps) {
  const [input, setInput] = useState(initial)
  return (
    <form
      role="search"
      className="flex gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        const trimmed = input.trim()
        if (trimmed) {
          onSearch(trimmed)
        }
      }}
    >
      <input
        type="search"
        aria-label="요청 번호"
        placeholder="요청 번호 LR-20261201-000001"
        autoComplete="off"
        value={input}
        onChange={(event) => setInput(event.target.value)}
        className="h-9 w-64 rounded-lg border border-line bg-surface px-3 text-sm placeholder:text-stone-400"
      />
      <Button type="submit" variant="secondary" className="h-9 px-3.5">
        찾기
      </Button>
    </form>
  )
}

function RequestTable({ rows }: { rows: StaffLoanRequestSummary[] }) {
  const navigate = useNavigate()
  return (
    <div className="mt-2 overflow-x-auto rounded-xl border border-line bg-surface">
      <table className="w-full min-w-[56rem] text-left text-sm">
        <thead className="border-b border-line text-xs text-ink-soft">
          <tr>
            <th scope="col" className="px-4 py-2.5 font-medium">요청 번호</th>
            <th scope="col" className="px-3 py-2.5 font-medium">상태</th>
            <th scope="col" className="px-3 py-2.5 font-medium">책</th>
            <th scope="col" className="px-3 py-2.5 font-medium">신청자</th>
            <th scope="col" className="px-3 py-2.5 font-medium">제공관 → 요청관</th>
            <th scope="col" className="px-3 py-2.5 font-medium">신청일</th>
            <th scope="col" className="px-4 py-2.5 font-medium">수령 기한</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => {
            const pickupOverdue = row.status === 'ARRIVED' && row.pickupDueDate !== null && daysUntil(row.pickupDueDate) < 0
            return (
              <tr
                key={row.loanRequestId}
                onClick={() => navigate(`/staff/requests/${row.loanRequestId}`)}
                className="cursor-pointer transition-colors hover:bg-primary-50/60"
              >
                <td className="px-4 py-3 whitespace-nowrap">
                  <Link
                    to={`/staff/requests/${row.loanRequestId}`}
                    onClick={(event) => event.stopPropagation()}
                    className="font-medium text-primary-800 underline-offset-2 hover:underline"
                  >
                    {row.requestNo}
                  </Link>
                </td>
                <td className="px-3 py-3">
                  <Badge tone={STATUS_TONE[row.status] ?? 'stone'}>{STATUS_LABEL[row.status] ?? row.status}</Badge>
                </td>
                <td className="px-3 py-3">
                  <p className="font-medium break-keep">{row.title}</p>
                  <p className="mt-0.5 text-xs text-ink-soft">
                    <span className="font-mono">{row.barcode}</span>
                    {row.callNumber && <span> · {row.callNumber}</span>}
                  </p>
                </td>
                <td className="px-3 py-3 whitespace-nowrap">{row.patronName}</td>
                <td className="px-3 py-3 whitespace-nowrap">
                  {row.lendingLibraryName} <span className="text-ink-soft">→</span> {row.borrowingLibraryName}
                </td>
                <td className="px-3 py-3 whitespace-nowrap text-ink-soft tabular-nums">
                  {formatShortDate(row.requestedAt)}
                </td>
                <td
                  className={`px-4 py-3 whitespace-nowrap tabular-nums ${
                    pickupOverdue ? 'font-medium text-rose-700' : 'text-ink-soft'
                  }`}
                >
                  {row.pickupDueDate ? formatShortDate(row.pickupDueDate) : '–'}
                  {pickupOverdue && ' 지남'}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
