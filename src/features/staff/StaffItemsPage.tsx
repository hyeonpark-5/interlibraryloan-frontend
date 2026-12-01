import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Pagination } from '@/components/ui/Pagination'
import type { StaffItemSummary } from '@/lib/api/types'
import { joinText } from '@/lib/format'
import { fetchStaffItems, staffItemKeys, type StaffItemsParams } from './api'
import { ITEM_STATUS_LABEL, ITEM_STATUS_TONE } from './labels'
import { STATUS_LABEL, STATUS_TONE } from './status'

const PAGE_SIZE = 20
const MIN_KEYWORD_LENGTH = 2

type Mode = 'barcode' | 'keyword'

const MODES: { mode: Mode; label: string; placeholder: string; hint: string }[] = [
  {
    mode: 'barcode',
    label: '등록번호',
    placeholder: '책의 등록번호를 스캔하세요',
    hint: '모든 도서관의 자료에서 찾습니다. 다른 도서관 책을 반납받을 때 씁니다.',
  },
  {
    mode: 'keyword',
    label: '제목·저자',
    placeholder: '제목 또는 저자',
    hint: '우리 도서관의 자료만 찾습니다.',
  },
]

function pageIndexOf(raw: string | null): number {
  const page = Number(raw)
  return Number.isSafeInteger(page) && page >= 1 ? page - 1 : 0
}

/**
 * 자료 찾기. 데스크에서 책을 스캔해 그 책에 걸린 상호대차 요청을 찾는 출발점이다.
 * 찾은 요청을 열면 지금 할 수 있는 행동이 나온다.
 */
export function StaffItemsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const barcode = (searchParams.get('barcode') ?? '').trim()
  const keyword = (searchParams.get('keyword') ?? '').trim()
  const page = pageIndexOf(searchParams.get('page'))
  // 주소에 검색한 값이 있으면 그 방식으로, 없으면 사서가 고른 방식으로 시작한다
  const searchedMode: Mode | null = barcode ? 'barcode' : keyword ? 'keyword' : null
  const [chosenMode, setChosenMode] = useState<Mode>('barcode')
  const mode = searchedMode ?? chosenMode
  const searched = barcode !== '' || keyword.length >= MIN_KEYWORD_LENGTH

  const params: StaffItemsParams = barcode ? { barcode, page: 0, size: PAGE_SIZE } : { keyword, page, size: PAGE_SIZE }

  const items = useQuery({
    queryKey: staffItemKeys.list(params),
    queryFn: ({ signal }) => fetchStaffItems(params, signal),
    enabled: searched,
    placeholderData: keepPreviousData,
  })

  const current = MODES.find((candidate) => candidate.mode === mode)!

  return (
    <div>
      <h1 className="text-xl font-semibold">자료 찾기</h1>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label="찾는 방식" className="inline-flex rounded-lg bg-stone-200/70 p-1 text-sm">
          {MODES.map((candidate) => {
            const selected = candidate.mode === mode
            return (
              <button
                key={candidate.mode}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setChosenMode(candidate.mode)
                  setSearchParams({})
                }}
                className={`rounded-md px-3.5 py-1.5 transition-colors ${
                  selected ? 'bg-surface font-medium text-primary-800 shadow-sm' : 'text-ink-soft hover:text-ink'
                }`}
              >
                {candidate.label}
              </button>
            )
          })}
        </div>
        {/* 방식이나 주소의 검색 값이 바뀌면 입력칸을 그 값으로 다시 시작한다 */}
        <SearchForm
          key={`${mode}:${barcode || keyword}`}
          mode={mode}
          placeholder={current.placeholder}
          initial={mode === 'barcode' ? barcode : keyword}
          onSearch={(value) => setSearchParams(mode === 'barcode' ? { barcode: value } : { keyword: value })}
        />
      </div>
      <p className="mt-2 text-sm text-ink-soft">{current.hint}</p>

      <div className="mt-4">
        {!searched ? (
          <EmptyState
            title="책을 스캔하거나 제목으로 찾아보세요"
            description="자료에 진행 중인 상호대차 요청이 있으면 함께 나옵니다."
          />
        ) : items.isPending ? (
          <div
            role="status"
            aria-label="자료를 찾는 중입니다"
            className="h-40 animate-pulse rounded-xl bg-stone-200/60"
          />
        ) : items.isError ? (
          <EmptyState title="자료를 찾지 못했습니다" description={items.error.message}>
            <Button onClick={() => items.refetch()}>다시 시도</Button>
          </EmptyState>
        ) : items.data.totalElements === 0 ? (
          <EmptyState
            title={mode === 'barcode' ? '그 등록번호의 자료가 없습니다' : '우리 도서관에 그런 자료가 없습니다'}
            description={mode === 'barcode' ? '번호를 다시 스캔해 주세요.' : '다른 검색어로 찾아보세요.'}
          />
        ) : (
          <section aria-busy={items.isPlaceholderData} className={items.isPlaceholderData ? 'opacity-60' : ''}>
            <p className="text-sm text-ink-soft">{items.data.totalElements}권</p>
            <ItemTable rows={items.data.items} />
            <Pagination
              page={items.data.page}
              totalPages={items.data.totalPages}
              onChange={(next) => {
                setSearchParams({ keyword, ...(next > 0 ? { page: String(next + 1) } : {}) })
                window.scrollTo({ top: 0 })
              }}
            />
          </section>
        )}
      </div>
    </div>
  )
}

interface SearchFormProps {
  mode: Mode
  placeholder: string
  initial: string
  onSearch: (value: string) => void
}

function SearchForm({ mode, placeholder, initial, onSearch }: SearchFormProps) {
  const [input, setInput] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // 스캐너는 입력칸에 글자를 치고 Enter를 누른다. 입력칸을 늘 잡아 두고,
  // 방금 찾은 값은 선택해 둬서 다음 스캔이 그 값을 덮어쓰게 한다
  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const trimmed = input.trim()
    if (trimmed === '') {
      setError(mode === 'barcode' ? '등록번호를 입력해 주세요.' : '검색어를 입력해 주세요.')
      return
    }
    if (mode === 'keyword' && trimmed.length < MIN_KEYWORD_LENGTH) {
      setError(`검색어를 ${MIN_KEYWORD_LENGTH}글자 이상 입력해 주세요.`)
      return
    }
    onSearch(trimmed)
    inputRef.current?.select()
  }

  return (
    <form onSubmit={submit} noValidate role="search" className="min-w-72 flex-1">
      <div className="flex gap-2">
        <input
          ref={inputRef}
          type="search"
          aria-label={mode === 'barcode' ? '등록번호' : '검색어'}
          placeholder={placeholder}
          autoComplete="off"
          value={input}
          onChange={(event) => {
            setInput(event.target.value)
            setError(null)
          }}
          aria-invalid={error !== null}
          aria-describedby={error ? 'item-search-error' : undefined}
          className={`h-10 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-sm placeholder:font-sans placeholder:text-stone-400 aria-invalid:border-rose-400 ${
            mode === 'barcode' ? 'font-mono' : ''
          }`}
        />
        <Button type="submit">찾기</Button>
      </div>
      {error && (
        <p id="item-search-error" role="alert" className="mt-2 text-sm text-rose-700">
          {error}
        </p>
      )}
    </form>
  )
}

function ItemTable({ rows }: { rows: StaffItemSummary[] }) {
  const navigate = useNavigate()
  return (
    <div className="mt-2 overflow-x-auto rounded-xl border border-line bg-surface">
      <table className="w-full min-w-[56rem] text-left text-sm">
        <thead className="border-b border-line text-xs text-ink-soft">
          <tr>
            <th scope="col" className="px-4 py-2.5 font-medium">등록번호</th>
            <th scope="col" className="px-3 py-2.5 font-medium">책</th>
            <th scope="col" className="px-3 py-2.5 font-medium">소장 도서관</th>
            <th scope="col" className="px-3 py-2.5 font-medium">청구기호 · 위치</th>
            <th scope="col" className="px-3 py-2.5 font-medium">자료 상태</th>
            <th scope="col" className="px-4 py-2.5 font-medium">진행 중인 요청</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => {
            const request = row.activeRequest
            return (
              <tr
                key={row.itemId}
                onClick={request ? () => navigate(`/staff/requests/${request.loanRequestId}`) : undefined}
                className={request ? 'cursor-pointer transition-colors hover:bg-primary-50/60' : ''}
              >
                <td className="px-4 py-3 font-mono whitespace-nowrap">{row.barcode}</td>
                <td className="px-3 py-3">
                  <p className="font-medium break-keep">{joinText([row.title, row.volume], ' ')}</p>
                  {row.author && <p className="mt-0.5 text-xs text-ink-soft">{row.author}</p>}
                  {row.accessoryNote && (
                    <p className="mt-1">
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">
                        부록: {row.accessoryNote}
                      </span>
                    </p>
                  )}
                </td>
                <td className="px-3 py-3 whitespace-nowrap">{row.libraryName}</td>
                <td className="px-3 py-3 whitespace-nowrap text-ink-soft">
                  {joinText([row.callNumber, row.shelfLocation]) || '–'}
                </td>
                <td className="px-3 py-3">
                  <Badge tone={ITEM_STATUS_TONE[row.status] ?? 'stone'}>
                    {ITEM_STATUS_LABEL[row.status] ?? row.status}
                  </Badge>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {request ? (
                    <span className="inline-flex items-center gap-2">
                      <Link
                        to={`/staff/requests/${request.loanRequestId}`}
                        onClick={(event) => event.stopPropagation()}
                        className="font-medium text-primary-800 underline-offset-2 hover:underline"
                      >
                        {request.requestNo}
                      </Link>
                      <Badge tone={STATUS_TONE[request.status] ?? 'stone'}>
                        {STATUS_LABEL[request.status] ?? request.status}
                      </Badge>
                    </span>
                  ) : (
                    <span className="text-ink-soft">없음</span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
