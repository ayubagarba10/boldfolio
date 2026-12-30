import * as React from 'react'

import { cn } from '@/lib/utils'

/** Standard card. Pass `paper` for document-like content shown as the finished product. */
function InkCard({
  className,
  paper = false,
  ...props
}: React.ComponentProps<'div'> & { paper?: boolean }) {
  return (
    <div
      data-slot="ink-card"
      className={cn('ink-card', paper && 'ink-card--paper', className)}
      {...props}
    />
  )
}

function InkCardHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="ink-card-header"
      className={cn('mb-4 flex items-center justify-between gap-3', className)}
      {...props}
    />
  )
}

/** A selectable option card: a real <button>. Set aria-pressed (or data-selected) when chosen. */
function InkOptionCard({ className, ...props }: React.ComponentProps<'button'>) {
  return (
    <button
      type="button"
      data-slot="ink-option-card"
      className={cn('ink-card ink-option', className)}
      {...props}
    />
  )
}

export { InkCard, InkCardHeader, InkOptionCard }
