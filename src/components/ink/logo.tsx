import { cn } from '@/lib/utils'

interface LogoProps {
  className?: string
  /** Overrides for the name text. Defaults keep the original look (bold, text-lg). */
  nameClassName?: string
  /** Overrides for the square mark. Defaults: 28x28px, 8px radius. */
  markClassName?: string
}

/** The BoldFolio mark and name. One component, used everywhere the logo appears. */
export function Logo({ className, nameClassName, markClassName }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <span
        aria-hidden="true"
        className={cn(
          'flex size-7 shrink-0 items-center justify-center rounded-[8px] bg-ink-primary',
          markClassName
        )}
      >
        <span className="text-xs font-bold text-ink-on-primary">B</span>
      </span>
      <span className={cn('text-ink-text', nameClassName ?? 'text-lg font-bold')}>BoldFolio</span>
    </span>
  )
}
