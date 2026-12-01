import { Link, NavLink, Outlet } from 'react-router'

const NAV_ITEMS = [
  { to: '/books', label: '책 찾기' },
  { to: '/requests', label: '내 신청' },
]

/** 이용자용 화면 틀. 휴대폰에서도 보기 쉽게 한 단으로 둔다 */
export function PatronLayout() {
  return (
    <div className="min-h-dvh">
      <header className="bg-primary-700 text-white">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
          <Link to="/" className="text-lg font-semibold tracking-tight">
            상호대차
          </Link>
          <nav className="flex gap-1 text-sm">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-1.5 transition-colors ${
                    isActive ? 'bg-white/15 font-medium' : 'text-primary-100 hover:bg-white/10'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
