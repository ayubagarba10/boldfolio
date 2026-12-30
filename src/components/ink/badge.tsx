import * as React from 'react'

import { cn } from '@/lib/utils'

/** Shows the existing human-readable label from the data, never a raw id. */
function InkBadge({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span data-slot="ink-badge" className={cn('ink-badge text-xs font-medium', className)} {...props} />
  )
}

/** Clickable chip. Set aria-pressed={true} for the selected state. */
function InkChip({ className, ...props }: React.ComponentProps<'button'>) {
  return (
    <button
      type="button"
      data-slot="ink-chip"
      className={cn('ink-chip text-sm font-medium', className)}
      {...props}
    />
  )
}

function InkAvatar({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="ink-avatar"
      className={cn('ink-avatar flex shrink-0 items-center justify-center overflow-hidden', className)}
      {...props}
    />
  )
}

export { InkBadge, InkChip, InkAvatar }
