import { Check, Minus } from 'lucide-react'

/** Replaces the raw ✓ and — glyphs. */
function StatusIcon({ ok, className }: { ok: boolean; className?: string }) {
  return ok ? (
    <Check aria-hidden="true" className={className ?? 'size-4 text-ink-text'} />
  ) : (
    <Minus aria-hidden="true" className={className ?? 'size-4 text-ink-secondary'} />
  )
}

export { StatusIcon }
