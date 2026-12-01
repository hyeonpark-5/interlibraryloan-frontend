import { useEffect } from 'react'
import { Navigate, Outlet } from 'react-router'
import { Button } from '@/components/ui/Button'
import { isApiError } from '@/lib/api/client'
import type { MyInfo } from '@/lib/api/types'
import { clearSession } from '@/lib/session'
import { homePathOf } from './labels'
import { useMe, useSessionUserId } from './useMe'

interface RequireActorProps {
  /** 이 아래 화면을 쓸 수 있는 계정 유형 */
  type: MyInfo['type']
}

/**
 * 화면 접근 가드. 계정을 고르지 않았으면 계정 고르기로, 유형이 다른 계정이면 그 유형의 첫 화면으로 보낸다.
 * 화면을 가르는 편의일 뿐이고, 실제 권한 검사는 백엔드가 한다.
 */
export function RequireActor({ type }: RequireActorProps) {
  const userId = useSessionUserId()
  const me = useMe()

  if (userId === null) {
    return <Navigate to="/login" replace />
  }
  if (me.isPending) {
    return <FullPageMessage title="계정을 확인하는 중입니다" />
  }
  if (me.isError) {
    const rejected = isApiError(me.error) && (me.error.status === 401 || me.error.status === 403)
    if (rejected) {
      return <InvalidSession />
    }
    return (
      <FullPageMessage title="계정을 확인하지 못했습니다" description={me.error.message}>
        <Button onClick={() => me.refetch()}>다시 시도</Button>
      </FullPageMessage>
    )
  }
  if (me.data.type !== type) {
    return <Navigate to={homePathOf(me.data)} replace />
  }
  return <Outlet />
}

/** 저장된 계정을 더는 쓸 수 없다. 계정을 내려놓으면 가드가 계정 고르기로 보낸다 */
function InvalidSession() {
  useEffect(() => {
    clearSession()
  }, [])
  return null
}

interface FullPageMessageProps {
  title: string
  description?: string
  children?: React.ReactNode
}

function FullPageMessage({ title, description, children }: FullPageMessageProps) {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <p className="font-medium">{title}</p>
      {description && <p className="mt-1 text-sm text-ink-soft">{description}</p>}
      {children && <div className="mt-6">{children}</div>}
    </div>
  )
}
