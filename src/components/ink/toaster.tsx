'use client'

import { Toaster as Sonner, type ToasterProps } from 'sonner'

/**
 * Ink Proof toasts. Mounted by a changed page; sonner has one global toaster in the root
 * layout, so toasts shown through this one pass `toasterId: 'ink'`:
 *   toast.error('...', { toasterId: 'ink' })
 */
function InkToaster({ ...props }: ToasterProps) {
  return (
    <Sonner
      id="ink"
      theme="light"
      toastOptions={{ classNames: { toast: 'ink-toast' } }}
      {...props}
    />
  )
}

export { InkToaster }
