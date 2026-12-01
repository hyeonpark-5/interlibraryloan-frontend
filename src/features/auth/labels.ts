import type { MyInfo, UserRole } from '@/lib/api/types'

export const ROLE_LABEL: Record<UserRole, string> = {
  PATRON: '이용자',
  LIBRARIAN: '사서',
  LIBRARY_MANAGER: '도서관 관리자',
}

/** 계정 유형에 맞는 첫 화면. 이용자는 책 찾기, 사서는 업무함 */
export function homePathOf(me: Pick<MyInfo, 'type'>): string {
  return me.type === 'PATRON' ? '/books' : '/staff/requests'
}
