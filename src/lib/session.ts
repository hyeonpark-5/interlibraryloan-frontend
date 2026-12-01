/**
 * 임시 로그인 상태. 백엔드에 로그인이 생기기 전까지는 계정 id를 브라우저에 적어 두고
 * 요청마다 X-User-Id 헤더로 보낸다. 로그인이 생기면 이 파일과 API 클라이언트의 헤더 부분만 바꾼다.
 */
const STORAGE_KEY = 'ill.userId'

const listeners = new Set<() => void>()

function notify(): void {
  for (const listener of listeners) {
    listener()
  }
}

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
  notify()
}

export function clearSession(): void {
  localStorage.removeItem(STORAGE_KEY)
  notify()
}

/** 계정이 바뀌면 알려준다. 다른 탭에서 바뀐 것도 함께 알린다 */
export function subscribeSession(listener: () => void): () => void {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}
