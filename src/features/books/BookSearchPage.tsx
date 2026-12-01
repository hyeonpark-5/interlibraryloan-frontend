import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Pagination } from '@/components/ui/Pagination'
import type { BookSummary } from '@/lib/api/types'
import { bookTitle, joinText } from '@/lib/format'
import { bookKeys, MIN_KEYWORD_LENGTH, searchBooks } from './api'

const PAGE_SIZE = 20

/** 주소의 page는 사람이 읽기 쉽게 1부터 센다. API에는 0부터 세는 값을 넘긴다 */
function pageIndexOf(raw: string | null): number {
  const page = Number(raw)
  return Number.isSafeInteger(page) && page >= 1 ? page - 1 : 0
}

/**
 * 책 찾기. 검색어와 쪽 번호를 주소에 둬서 뒤로 가기와 새로 고침에도 결과가 그대로다.
 */
export function BookSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const keyword = (searchParams.get('keyword') ?? '').trim()
  const page = pageIndexOf(searchParams.get('page'))
  const searchable = keyword.length >= MIN_KEYWORD_LENGTH

  const books = useQuery({
    queryKey: bookKeys.search(keyword, page, PAGE_SIZE),
    queryFn: ({ signal }) => searchBooks({ keyword, page, size: PAGE_SIZE }, signal),
    enabled: searchable,
    placeholderData: keepPreviousData,
  })

  function goToPage(next: number) {
    setSearchParams({ keyword, page: String(next + 1) })
    window.scrollTo({ top: 0 })
  }

  return (
    <div>
      <h1 className="text-xl font-semibold">책 찾기</h1>
      {/* 주소의 검색어가 바뀌면 입력칸도 그 값으로 다시 시작한다 */}
      <SearchForm key={keyword} initialKeyword={keyword} onSearch={(next) => setSearchParams({ keyword: next })} />

      <div className="mt-6">
        {!searchable ? (
          <EmptyState
            title="책 제목이나 저자로 찾아보세요"
            description="다른 도서관에 있는 책을 내 도서관에서 받아볼 수 있습니다."
          />
        ) : books.isPending ? (
          <ResultSkeleton />
        ) : books.isError ? (
          <EmptyState title="책을 찾지 못했습니다" description={books.error.message}>
            <Button onClick={() => books.refetch()}>다시 시도</Button>
          </EmptyState>
        ) : books.data.totalElements === 0 ? (
          <EmptyState title={`‘${keyword}’(으)로 찾은 책이 없습니다`} description="다른 검색어로 찾아보세요." />
        ) : (
          <section aria-busy={books.isPlaceholderData} className={books.isPlaceholderData ? 'opacity-60' : ''}>
            <p className="text-sm text-ink-soft">
              ‘{keyword}’ 검색 결과 <span className="font-medium text-ink">{books.data.totalElements}건</span>
            </p>
            <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
              {books.data.items.map((book) => (
                <BookRow key={book.bibRecordId} book={book} />
              ))}
            </ul>
            <Pagination page={books.data.page} totalPages={books.data.totalPages} onChange={goToPage} />
          </section>
        )}
      </div>
    </div>
  )
}

interface SearchFormProps {
  initialKeyword: string
  onSearch: (keyword: string) => void
}

function SearchForm({ initialKeyword, onSearch }: SearchFormProps) {
  const [input, setInput] = useState(initialKeyword)
  const [error, setError] = useState<string | null>(null)

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const trimmed = input.trim()
    if (trimmed.length < MIN_KEYWORD_LENGTH) {
      setError(`검색어를 ${MIN_KEYWORD_LENGTH}글자 이상 입력해 주세요.`)
      return
    }
    onSearch(trimmed)
  }

  return (
    <form onSubmit={submit} noValidate role="search" className="mt-4">
      <div className="flex gap-2">
        <input
          type="search"
          aria-label="검색어"
          placeholder="제목 또는 저자"
          autoComplete="off"
          value={input}
          onChange={(event) => {
            setInput(event.target.value)
            setError(null)
          }}
          aria-invalid={error !== null}
          aria-describedby={error ? 'book-search-error' : undefined}
          className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3.5 placeholder:text-stone-400 aria-invalid:border-rose-400"
        />
        <Button type="submit" className="h-11 px-5">
          검색
        </Button>
      </div>
      {error && (
        <p id="book-search-error" role="alert" className="mt-2 text-sm text-rose-700">
          {error}
        </p>
      )}
    </form>
  )
}

function BookRow({ book }: { book: BookSummary }) {
  const lendable = book.requestableItemCount > 0
  return (
    <li>
      <Link
        to={`/books/${book.bibRecordId}`}
        className="flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-primary-50/60 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
      >
        <div className="min-w-0">
          <p className="font-medium break-keep">{bookTitle(book)}</p>
          <p className="mt-0.5 text-sm text-ink-soft">
            {joinText([book.author, book.publisher, book.publishedYear]) || '저자 정보 없음'}
          </p>
        </div>
        {/* 좁은 화면에서는 제목 아래 한 줄로, 넓은 화면에서는 오른쪽에 둔다 */}
        <div className="flex shrink-0 items-center gap-2 sm:block sm:text-right">
          <Badge tone={lendable ? 'primary' : 'stone'}>
            {lendable ? `상호대차 가능 ${book.requestableItemCount}권` : '상호대차 불가'}
          </Badge>
          <p className="text-xs text-ink-soft sm:mt-1">소장 도서관 {book.holdingLibraryCount}곳</p>
        </div>
      </Link>
    </li>
  )
}

function ResultSkeleton() {
  return (
    <div role="status" aria-label="책을 찾는 중입니다">
      <div className="h-5 w-40 animate-pulse rounded bg-stone-200/70" />
      <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        {Array.from({ length: 5 }, (_, index) => (
          <li key={index} className="flex items-center justify-between gap-4 px-4 py-3.5">
            <div className="flex-1">
              <div className="h-5 w-2/5 animate-pulse rounded bg-stone-200/70" />
              <div className="mt-2 h-4 w-3/5 animate-pulse rounded bg-stone-200/70" />
            </div>
            <div className="h-5 w-24 animate-pulse rounded-full bg-stone-200/70" />
          </li>
        ))}
      </ul>
    </div>
  )
}
