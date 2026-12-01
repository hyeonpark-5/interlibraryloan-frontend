/** 값이 있는 것만 골라 가운뎃점으로 잇는다. 예) 저자 · 출판사 · 2020 */
export function joinText(parts: (string | number | null | undefined)[], separator = ' · '): string {
  return parts.filter((part) => part !== null && part !== undefined && part !== '').join(separator)
}

/** 글자 안에 그 낱말이 따로 떨어져 있는가. "[3]"의 3은 맞고, "19세기"의 1은 아니다 */
function containsToken(text: string, token: string): boolean {
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(^|[^0-9A-Za-z가-힣])${escaped}($|[^0-9A-Za-z가-힣])`).test(text)
}

/**
 * 권차와 권 제목을 붙인 책 제목. 예) 토지 3 : 제1부
 * 실제 소장 자료는 제목에 권차와 권 제목이 이미 들어 있기도 하다. 백엔드는 제목을 받은 그대로 두므로,
 * 제목에 이미 있는 것은 다시 붙이지 않는다.
 */
export function bookTitle(book: { title: string; volume?: string | null; volumeTitle?: string | null }): string {
  let title = book.title
  if (book.volume && !containsToken(title, book.volume)) {
    title += ` ${book.volume}`
  }
  if (book.volumeTitle && !title.includes(book.volumeTitle)) {
    title += ` : ${book.volumeTitle}`
  }
  return title
}

const LOCAL_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const DAY_MS = 24 * 60 * 60 * 1000

const DAY_FORMAT = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' })
const FULL_DATE_FORMAT = new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })

/**
 * 백엔드의 날짜 문자열을 Date로 바꾼다.
 * 날짜만 있는 값(2026-12-10)은 그날의 이곳 자정으로 읽는다. 그대로 Date에 넣으면 UTC 자정으로 읽혀 하루가 밀릴 수 있다.
 */
function toDate(value: string): Date {
  const match = LOCAL_DATE_PATTERN.exec(value)
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  }
  return new Date(value)
}

/** 기한처럼 가까운 날짜. 예) 12월 10일 (목) */
export function formatDay(value: string): string {
  return DAY_FORMAT.format(toDate(value))
}

/** 연도까지 적는 날짜. 예) 2026년 12월 1일 */
export function formatFullDate(value: string): string {
  return FULL_DATE_FORMAT.format(toDate(value))
}

const SHORT_DATE_FORMAT = new Intl.DateTimeFormat('ko-KR', { year: '2-digit', month: '2-digit', day: '2-digit' })

/** 표에 넣는 짧은 날짜. 예) 26. 12. 01. */
export function formatShortDate(value: string): string {
  return SHORT_DATE_FORMAT.format(toDate(value))
}

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('ko-KR', {
  year: '2-digit',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

/** 시각까지 적는 날짜. 예) 26. 12. 01. 10:12 */
export function formatDateTime(value: string): string {
  return DATE_TIME_FORMAT.format(toDate(value))
}

/** 오늘부터 그 날짜까지 남은 날 수. 지났으면 음수 */
export function daysUntil(localDate: string): number {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((toDate(localDate).getTime() - today.getTime()) / DAY_MS)
}

/** 기한까지 남은 날을 말로. 예) 3일 남음, 오늘까지, 2일 지남 */
export function remainingLabel(localDate: string): string {
  const days = daysUntil(localDate)
  if (days > 0) {
    return `${days}일 남음`
  }
  return days === 0 ? '오늘까지' : `${-days}일 지남`
}
