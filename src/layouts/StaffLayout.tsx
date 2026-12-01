import { Link, NavLink, Outlet } from 'react-router'
import { AccountMenu } from '@/features/auth/AccountMenu'

const NAV_ITEMS = [
  { to: '/staff/requests', label: '업무함' },
  { to: '/staff/items', label: '자료 찾기' },
]

/** 사서용 화면 틀. 데스크의 넓은 화면을 기준으로 왼쪽에 메뉴를 둔다 */
export function StaffLayout() {
  return (
    <div className="flex min-h-dvh">
      <aside className="flex w-56 shrink-0 flex-col border-r border-line bg-surface px-3 py-4">
        <Link to="/staff" className="block px-3 text-lg font-semibold tracking-tight text-primary-800">
          상호대차
          <span className="ml-1.5 rounded-md bg-primary-50 px-1.5 py-0.5 align-middle text-xs font-medium text-primary-700">
            사서
          </span>
        </Link>
        <nav className="mt-6 flex flex-col gap-1 text-sm">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 transition-colors ${
                  isActive ? 'bg-primary-50 font-medium text-primary-800' : 'text-ink-soft hover:bg-stone-100'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto border-t border-line px-3 pt-4">
          <AccountMenu />
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-8 py-6">
        <Outlet />
      </main>
    </div>
  )
}
