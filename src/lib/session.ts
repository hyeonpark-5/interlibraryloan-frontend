/**
 * 임시 로그인 상태. 백엔드에 로그인이 생기기 전까지는 계정 id를 브라우저에 적어 두고
 * 요청마다 X-User-Id 헤더로 보낸다. 로그인이 생기면 이 파일과 API 클라이언트의 헤더 부분만 바꾼다.
 */
const STORAGE_KEY = 'ill.userId'

export function getSessionUserId(): number | null {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (raw === null) {
    return null
  }
  const userId = Number(raw)
  return Number.isSafeInteger(userId) && userId > 0 ? userId : null
}

export function setSessionUserId(userId: number): void {
  localStorage.setItem(STORAGE_KEY, String(userId))
}

export function clearSession(): void {
  localStorage.removeItem(STORAGE_KEY)
}
