import * as React from 'react'

import { cn } from '@/lib/utils'

/** Shared empty state. It has no wording of its own: pass the page's existing text as children. */
function EmptyState({
  icon,
  action,
  className,
  children,
}: {
  icon?: React.ReactNode
  action?: React.ReactNode
  className?: string
  children?: React.ReactNode
}) {
  return (
    <div className={cn('flex flex-col items-center gap-3 px-6 py-12 text-center', className)}>
      {icon && <div className="text-ink-secondary [&_svg]:size-6">{icon}</div>}
      <div className="text-sm text-ink-text-muted">{children}</div>
      {action}
    </div>
  )
}

export { EmptyState }
