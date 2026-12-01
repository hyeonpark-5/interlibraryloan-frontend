import { Button } from './Button'

interface PaginationProps {
  /** 지금 쪽 번호. 0부터 센다 */
  page: number
  totalPages: number
  onChange: (page: number) => void
}

/** 이전·다음 쪽 이동. 한 쪽뿐이면 아무것도 그리지 않는다 */
export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) {
    return null
  }
  return (
    <nav aria-label="쪽 이동" className="mt-4 flex items-center justify-between">
      <Button variant="secondary" disabled={page <= 0} onClick={() => onChange(page - 1)}>
        이전
      </Button>
      <p className="text-sm text-ink-soft">
        {page + 1} / {totalPages}쪽
      </p>
      <Button variant="secondary" disabled={page >= totalPages - 1} onClick={() => onChange(page + 1)}>
        다음
      </Button>
    </nav>
  )
}
