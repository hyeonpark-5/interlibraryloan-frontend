import { getSessionUserId } from '@/lib/session'
import type { BlockReason, ErrorCode, FieldError } from './types'

const BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'

const USER_ID_HEADER = 'X-User-Id'

type QueryValue = string | number | boolean | null | undefined

interface RequestOptions {
  method?: 'GET' | 'POST'
  query?: Record<string, QueryValue>
  body?: unknown
  /** 저장된 계정 대신 이 계정으로 요청한다. 계정을 고르기 전에 확인할 때 쓴다 */
  userId?: number
  signal?: AbortSignal
}

interface ApiErrorInit {
  status: number
  code: ErrorCode | null
  title: string | null
  detail: string
  fieldErrors?: FieldError[]
  reasons?: BlockReason[]
}

/**
 * API 오류. 백엔드의 ProblemDetail 응답을 옮긴 것이다.
 * 화면은 문구가 아니라 code를 보고 분기한다. message는 그대로 보여줄 수 있는 안내 문구다.
 */
export class ApiError extends Error {
  /** HTTP 상태 코드. 서버에 닿지 못했으면 0 */
  readonly status: number
  readonly code: ErrorCode | null
  readonly title: string | null
  /** 입력 검증 실패(INVALID_INPUT)일 때 항목별 오류 */
  readonly fieldErrors: FieldError[]
  /** 신청 차단(LOAN_REQUEST_BLOCKED)일 때 걸린 이유 */
  readonly reasons: BlockReason[]

  constructor(init: ApiErrorInit) {
    super(init.detail)
    this.name = 'ApiError'
    this.status = init.status
    this.code = init.code
    this.title = init.title
    this.fieldErrors = init.fieldErrors ?? []
    this.reasons = init.reasons ?? []
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const url = new URL(path, BASE_URL)
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== null && value !== undefined && value !== '') {
      url.searchParams.set(key, String(value))
    }
  }
  return url.toString()
}

async function toApiError(response: Response): Promise<ApiError> {
  let problem: Record<string, unknown> = {}
  try {
    problem = (await response.json()) as Record<string, unknown>
  } catch {
    // 본문이 없거나 JSON이 아닌 오류 응답
  }
  return new ApiError({
    status: response.status,
    code: typeof problem.code === 'string' ? (problem.code as ErrorCode) : null,
    title: typeof problem.title === 'string' ? problem.title : null,
    detail: typeof problem.detail === 'string' ? problem.detail : '요청을 처리하지 못했습니다',
    fieldErrors: Array.isArray(problem.errors) ? (problem.errors as FieldError[]) : [],
    reasons: Array.isArray(problem.reasons) ? (problem.reasons as BlockReason[]) : [],
  })
}

/**
 * 백엔드 API를 부른다. 성공 응답에 본문이 없으면(204) undefined를 돌려준다.
 *
 * @throws ApiError 서버가 오류로 응답했거나 서버에 닿지 못한 경우
 */
export async function api<T = void>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', query, body, signal } = options
  const headers = new Headers()
  const userId = options.userId ?? getSessionUserId()
  if (userId !== null) {
    headers.set(USER_ID_HEADER, String(userId))
  }
  if (body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }

  let response: Response
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === 'AbortError') {
      throw cause
    }
    throw new ApiError({ status: 0, code: null, title: null, detail: '서버에 연결할 수 없습니다' })
  }

  if (!response.ok) {
    throw await toApiError(response)
  }
  if (response.status === 204) {
    return undefined as T
  }
  return (await response.json()) as T
}
