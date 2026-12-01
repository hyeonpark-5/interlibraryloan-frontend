import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/Button'
import { isApiError } from '@/lib/api/client'
import { setSessionUserId } from '@/lib/session'
import { fetchMe, meQueryKey } from './api'
import { homePathOf, ROLE_LABEL } from './labels'
import { useMe } from './useMe'

/** 로컬 합성 데이터의 계정. 개발 서버에서만 보여준다 */
const SAMPLE_ACCOUNTS = [
  { userId: 68, label: '이용자 · 강남' },
  { userId: 3, label: '사서 · 강남' },
  { userId: 6, label: '사서 · 강동' },
]

function messageOf(error: unknown): string {
  if (!isApiError(error)) {
    return '계정을 확인하지 못했습니다.'
  }
  if (error.status === 0) {
    return '서버에 연결할 수 없습니다. 백엔드가 켜져 있는지 확인해 주세요.'
  }
  switch (error.code) {
    case 'UNAUTHENTICATED':
      return '쓸 수 있는 계정이 아닙니다. 계정 번호를 확인해 주세요.'
    case 'ACCESS_DENIED':
      return '시스템 관리자 계정은 상호대차 화면을 쓸 수 없습니다.'
    default:
      return error.message
  }
}

/**
 * 계정 고르기. 로그인이 생기기 전까지 쓰는 임시 화면이다.
 * 계정 번호를 받아 내 정보 API로 확인하고, 이용자면 이용자 화면, 사서면 사서 화면으로 보낸다.
 */
export function LoginPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const current = useMe()
  const [input, setInput] = useState('')
  const [inputError, setInputError] = useState<string | null>(null)

  const signIn = useMutation({
    mutationFn: (userId: number) => fetchMe(userId),
    onSuccess: (me) => {
      // 앞 계정이 본 자료가 남지 않게 비우고 시작한다
      queryClient.clear()
      setSessionUserId(me.userId)
      queryClient.setQueryData(meQueryKey(me.userId), me)
      navigate(homePathOf(me), { replace: true })
    },
  })

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const trimmed = input.trim()
    if (!/^\d+$/.test(trimmed) || Number(trimmed) < 1 || !Number.isSafeInteger(Number(trimmed))) {
      setInputError('계정 번호를 숫자로 입력해 주세요.')
      return
    }
    setInputError(null)
    signIn.mutate(Number(trimmed))
  }

  const errorMessage = inputError ?? (signIn.isError ? messageOf(signIn.error) : null)

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-2xl font-semibold tracking-tight text-primary-800">상호대차</h1>
      <p className="mt-1 text-sm text-ink-soft">계정 번호로 들어갑니다. 이용자인지 사서인지에 따라 화면이 달라집니다.</p>

      {current.data && (
        <section className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-primary-200 bg-primary-50 p-4">
          <div className="min-w-0">
            <p className="truncate font-medium text-primary-900">{current.data.name}</p>
            <p className="truncate text-sm text-primary-800">
              {current.data.library.name} · {ROLE_LABEL[current.data.role]}
            </p>
          </div>
          <Button onClick={() => navigate(homePathOf(current.data), { replace: true })}>계속하기</Button>
        </section>
      )}

      <form onSubmit={submit} noValidate className="mt-6 rounded-xl border border-line bg-surface p-5">
        <label htmlFor="user-id" className="block text-sm font-medium">
          계정 번호
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="user-id"
            inputMode="numeric"
            autoComplete="off"
            autoFocus
            placeholder="68"
            value={input}
            onChange={(event) => {
              setInput(event.target.value)
              setInputError(null)
              signIn.reset()
            }}
            aria-invalid={errorMessage !== null}
            aria-describedby={errorMessage ? 'user-id-error' : undefined}
            className="h-10 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-sm placeholder:text-stone-400 aria-invalid:border-rose-400"
          />
          <Button type="submit" disabled={signIn.isPending}>
            {signIn.isPending ? '확인 중…' : '들어가기'}
          </Button>
        </div>
        {errorMessage && (
          <p id="user-id-error" role="alert" className="mt-2 text-sm text-rose-700">
            {errorMessage}
          </p>
        )}

        {import.meta.env.DEV && (
          <div className="mt-5 border-t border-line pt-4">
            <p className="text-xs text-ink-soft">시험 계정</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {SAMPLE_ACCOUNTS.map((account) => (
                <Button
                  key={account.userId}
                  variant="secondary"
                  className="h-8 px-3"
                  disabled={signIn.isPending}
                  onClick={() => {
                    setInput(String(account.userId))
                    setInputError(null)
                    signIn.mutate(account.userId)
                  }}
                >
                  {account.label}
                </Button>
              ))}
            </div>
          </div>
        )}
      </form>
    </div>
  )
}
