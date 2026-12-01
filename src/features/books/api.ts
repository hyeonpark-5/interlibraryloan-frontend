import { api } from '@/lib/api/client'
import type { BookDetail, BookSummary, PageResponse } from '@/lib/api/types'

/** 백엔드가 받는 가장 짧은 검색어 길이 */
export const MIN_KEYWORD_LENGTH = 2

export const bookKeys = {
  all: ['books'] as const,
  search: (keyword: string, page: number, size: number) => ['books', 'search', keyword, page, size] as const,
  detail: (bibRecordId: number) => ['books', 'detail', bibRecordId] as const,
}

interface SearchBooksParams {
  keyword: string
  /** 쪽 번호. 0부터 센다 */
  page: number
  size: number
}

/** 제목이나 저자에 검색어가 들어 있는 책을 찾는다 */
export function searchBooks(params: SearchBooksParams, signal?: AbortSignal): Promise<PageResponse<BookSummary>> {
  return api<PageResponse<BookSummary>>('/api/patron/books', { query: { ...params }, signal })
}

/** 책 한 권과 소장 자료. 자료마다 지금 내가 신청할 수 있는지가 함께 온다 */
export function fetchBook(bibRecordId: number, signal?: AbortSignal): Promise<BookDetail> {
  return api<BookDetail>(`/api/patron/books/${bibRecordId}`, { signal })
}
