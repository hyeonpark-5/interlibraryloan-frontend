import { api } from '@/lib/api/client'
import type { BookSummary, PageResponse } from '@/lib/api/types'

/** 백엔드가 받는 가장 짧은 검색어 길이 */
export const MIN_KEYWORD_LENGTH = 2

export const bookKeys = {
  search: (keyword: string, page: number, size: number) => ['books', 'search', keyword, page, size] as const,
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
