import { Link, NavLink, Outlet } from 'react-router'
import { AccountMenu } from '@/features/auth/AccountMenu'

const NAV_ITEMS = [
  { to: '/books', label: '책 찾기' },
  { to: '/requests', label: '내 신청' },
]

/** 이용자용 화면 틀. 휴대폰에서도 보기 쉽게 한 단으로 둔다 */
export function PatronLayout() {
  return (
    <div className="min-h-dvh">
      <header className="bg-primary-700 text-white">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-4 px-4">
          <Link to="/" className="shrink-0 text-lg font-semibold tracking-tight">
            상호대차
          </Link>
          <AccountMenu onDark />
        </div>
      </header>
      <nav className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-2xl gap-1 px-2 text-sm">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `border-b-2 px-3 py-3 transition-colors ${
                  isActive
                    ? 'border-primary-700 font-medium text-primary-800'
                    : 'border-transparent text-ink-soft hover:text-ink'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>
      <main className="mx-auto max-w-2xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
