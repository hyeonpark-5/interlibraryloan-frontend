import { ROLE_LABEL } from './labels'
import { useMe, useSignOut } from './useMe'

interface AccountMenuProps {
  /** 어두운 바탕 위에 한 줄로 놓이는가 (이용자 화면의 머리글) */
  onDark?: boolean
}

/** 지금 계정이 누구인지 보여주고, 다른 계정으로 바꿀 수 있게 한다 */
export function AccountMenu({ onDark = false }: AccountMenuProps) {
  const me = useMe()
  const signOut = useSignOut()
  if (!me.data) {
    return null
  }
  const { name, library, role } = me.data

  if (onDark) {
    return (
      <div className="flex min-w-0 items-center gap-3 text-sm">
        <p className="min-w-0 truncate text-primary-100">
          <span className="font-medium text-white">{name}</span>
          <span className="hidden sm:inline"> · {library.name}</span>
        </p>
        <button
          type="button"
          onClick={signOut}
          className="shrink-0 rounded-lg border border-white/30 px-2.5 py-1 text-xs text-white hover:bg-white/10"
        >
          계정 바꾸기
        </button>
      </div>
    )
  }

  return (
    <div className="min-w-0 text-sm">
      <p className="truncate font-medium text-ink">{name}</p>
      <p className="truncate text-xs text-ink-soft">
        {library.name} · {ROLE_LABEL[role]}
      </p>
      <button
        type="button"
        onClick={signOut}
        className="mt-2 rounded-lg border border-line px-2.5 py-1 text-xs text-ink-soft hover:bg-stone-100 hover:text-ink"
      >
        계정 바꾸기
      </button>
    </div>
  )
}
