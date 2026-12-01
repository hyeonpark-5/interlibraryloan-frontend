import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="text-xl font-semibold">찾을 수 없는 화면입니다</h1>
      <p className="mt-1 text-sm text-ink-soft">주소가 바뀌었거나 없는 화면입니다.</p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-lg bg-primary-700 px-4 py-2 text-sm font-medium text-white hover:bg-primary-800"
      >
        처음으로
      </Link>
    </div>
  )
}
