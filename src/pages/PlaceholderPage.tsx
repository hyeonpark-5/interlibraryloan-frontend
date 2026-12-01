interface PlaceholderPageProps {
  title: string
}

/** 아직 만들지 않은 화면의 자리표시. 화면을 만들면 라우터에서 바꿔 끼운다 */
export function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <section className="rounded-xl border border-line bg-surface p-6">
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="mt-1 text-sm text-ink-soft">준비 중인 화면입니다.</p>
    </section>
  )
}
