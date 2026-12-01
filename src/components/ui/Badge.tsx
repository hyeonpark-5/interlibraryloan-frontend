export type BadgeTone = 'primary' | 'sky' | 'amber' | 'emerald' | 'stone' | 'rose'

const TONE_CLASS: Record<BadgeTone, string> = {
  primary: 'bg-primary-50 text-primary-800',
  sky: 'bg-sky-100 text-sky-800',
  amber: 'bg-amber-100 text-amber-800',
  emerald: 'bg-emerald-100 text-emerald-800',
  stone: 'bg-stone-100 text-stone-600',
  rose: 'bg-rose-100 text-rose-800',
}

interface BadgeProps {
  tone?: BadgeTone
  children: React.ReactNode
}

export function Badge({ tone = 'stone', children }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${TONE_CLASS[tone]}`}
    >
      {children}
    </span>
  )
}
