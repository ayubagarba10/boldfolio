import * as React from 'react'

import { cn } from '@/lib/utils'

/** Runs along the top edge of a `relative` parent (e.g. a chat header) while work is in progress. */
function IndeterminateBar({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('ink-indeterminate', className)} />
}

/** Placeholder block shown while content loads. Size it with className. */
function SkeletonShimmer({ className, ...props }: React.ComponentProps<'div'>) {
  return <div aria-hidden="true" className={cn('ink-skeleton', className)} {...props} />
}

/** Three bouncing dots, for a "someone is typing" indicator. */
function TypingDots({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn('ink-typing', className)}>
      <span />
      <span />
      <span />
    </span>
  )
}

/** Existing loading text with a moving highlight. Pass the text that is already there. */
function TextShimmer({ className, ...props }: React.ComponentProps<'span'>) {
  return <span className={cn('ink-text-shimmer', className)} {...props} />
}

export { IndeterminateBar, SkeletonShimmer, TypingDots, TextShimmer }
