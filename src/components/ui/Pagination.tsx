interface PaginationProps {
  /** 지금 쪽 번호. 0부터 센다 */
  page: number
  totalPages: number
  onChange: (page: number) => void
}

type PageItem = number | 'gap'

/**
 * 보여줄 쪽 번호. 처음과 끝, 지금 쪽과 그 앞뒤 한 쪽씩을 두고 나머지는 말줄임으로 줄인다.
 * 말줄임이 한 쪽만 가리면 그냥 그 쪽 번호를 보여준다. 예) 47쪽 중 6쪽이면 1 … 5 6 7 … 47
 */
function pageItems(page: number, totalPages: number): PageItem[] {
  const shown = [0, totalPages - 1, page - 1, page, page + 1]
    .filter((candidate) => candidate >= 0 && candidate < totalPages)
    .filter((candidate, index, all) => all.indexOf(candidate) === index)
    .sort((a, b) => a - b)

  const items: PageItem[] = []
  shown.forEach((current, index) => {
    const previous = shown[index - 1]
    if (previous !== undefined && current - previous === 2) {
      items.push(previous + 1)
    } else if (previous !== undefined && current - previous > 2) {
      items.push('gap')
    }
    items.push(current)
  })
  return items
}

// 가운데 쪽에서는 버튼이 9개가 된다. 휴대폰 폭(375px)에도 들어가도록 좁은 화면에서는 버튼과 간격을 줄인다
const ITEM_CLASS = 'inline-flex h-9 min-w-8 items-center justify-center rounded-lg px-2 text-sm tabular-nums sm:min-w-9'

/** 쪽 이동. 한 쪽뿐이면 아무것도 그리지 않는다 */
export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) {
    return null
  }
  const items = pageItems(page, totalPages)
  return (
    <nav aria-label="쪽 이동" className="mt-4 flex items-center justify-center gap-0.5 sm:gap-1">
      <button
        type="button"
        disabled={page <= 0}
        onClick={() => onChange(page - 1)}
        aria-label="이전 쪽"
        className={`${ITEM_CLASS} text-ink-soft hover:bg-stone-200/60 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent`}
      >
        <span aria-hidden="true">‹</span>
      </button>
      {items.map((item, index) =>
        item === 'gap' ? (
          <span key={`gap-${index}`} aria-hidden="true" className={`${ITEM_CLASS} text-stone-400`}>
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            aria-label={`${item + 1}쪽`}
            aria-current={item === page ? 'page' : undefined}
            className={`${ITEM_CLASS} ${
              item === page
                ? 'bg-primary-700 font-medium text-white'
                : 'text-ink hover:bg-stone-200/60'
            }`}
          >
            {item + 1}
          </button>
        ),
      )}
      <button
        type="button"
        disabled={page >= totalPages - 1}
        onClick={() => onChange(page + 1)}
        aria-label="다음 쪽"
        className={`${ITEM_CLASS} text-ink-soft hover:bg-stone-200/60 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent`}
      >
        <span aria-hidden="true">›</span>
      </button>
    </nav>
  )
}
