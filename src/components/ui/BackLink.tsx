import { Link, useLocation, useNavigate } from 'react-router'

interface BackLinkProps {
  /** 주소로 바로 들어와 돌아갈 곳이 없을 때 갈 화면 */
  fallbackTo: string
  fallbackLabel: string
}

/** 앱 안에서 넘어왔으면 바로 앞 화면으로 돌아가고, 주소로 바로 왔으면 정해 둔 화면으로 간다 */
export function BackLink({ fallbackTo, fallbackLabel }: BackLinkProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const className = 'mb-4 inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink'
  if (location.key === 'default') {
    return (
      <Link to={fallbackTo} className={className}>
        <span aria-hidden="true">←</span> {fallbackLabel}
      </Link>
    )
  }
  return (
    <button type="button" onClick={() => navigate(-1)} className={className}>
      <span aria-hidden="true">←</span> 뒤로
    </button>
  )
}
