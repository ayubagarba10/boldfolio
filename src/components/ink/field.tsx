import * as React from 'react'

import { cn } from '@/lib/utils'

function InkInput({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="ink-input"
      className={cn('ink-field text-base md:text-sm', className)}
      {...props}
    />
  )
}

/** Grows with its content, like the existing Textarea. */
function InkTextarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="ink-textarea"
      className={cn('ink-field field-sizing-content text-base md:text-sm', className)}
      {...props}
    />
  )
}

function InkSelect({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <select
      data-slot="ink-select"
      className={cn('ink-field text-base md:text-sm', className)}
      {...props}
    />
  )
}

export { InkInput, InkTextarea, InkSelect }
