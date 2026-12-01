interface EmptyStateProps {
  title: string
  description?: string
  /** 다음에 할 수 있는 행동. 버튼 등 */
  children?: React.ReactNode
}

/** 보여줄 것이 없을 때의 안내. 빈 목록, 검색 전, 오류에 쓴다 */
export function EmptyState({ title, description, children }: EmptyStateProps) {
  return (
    <div className="rounded-xl border border-dashed border-line px-6 py-12 text-center">
      <p className="font-medium">{title}</p>
      {description && <p className="mt-1 text-sm text-ink-soft">{description}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  )
}
