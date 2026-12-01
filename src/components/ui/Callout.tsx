import type { BadgeTone } from './Badge'

const TONE_CLASS: Record<BadgeTone, string> = {
  primary: 'bg-primary-100 text-primary-800',
  sky: 'bg-sky-100 text-sky-800',
  amber: 'bg-amber-100 text-amber-800',
  emerald: 'bg-emerald-100 text-emerald-800',
  stone: 'bg-stone-200/70 text-stone-700',
  rose: 'bg-rose-100 text-rose-800',
}

interface CalloutProps {
  tone: BadgeTone
  title: string
  children?: React.ReactNode
}

/** 지금 상황과 할 일을 알리는 안내 상자 */
export function Callout({ tone, title, children }: CalloutProps) {
  return (
    <section role="status" className={`rounded-xl px-4 py-3 break-keep ${TONE_CLASS[tone]}`}>
      <p className="font-medium">{title}</p>
      {children && <div className="mt-0.5 text-sm">{children}</div>}
    </section>
  )
}
