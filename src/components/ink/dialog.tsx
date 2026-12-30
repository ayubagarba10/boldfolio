'use client'

import * as React from 'react'
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'

import { cn } from '@/lib/utils'

function InkDialog({ ...props }: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="ink-dialog" {...props} />
}

function InkDialogTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="ink-dialog-trigger" {...props} />
}

function InkDialogClose({ ...props }: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="ink-dialog-close" {...props} />
}

/** Use this for every delete confirmation instead of the browser confirm(). */
function InkDialogContent({ className, children, ...props }: DialogPrimitive.Popup.Props) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop data-slot="ink-dialog-overlay" className="ink-overlay" />
      <DialogPrimitive.Popup
        data-slot="ink-dialog-content"
        className={cn('ink-dialog grid gap-4 text-sm', className)}
        {...props}
      >
        {children}
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  )
}

function InkDialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="ink-dialog-title"
      className={cn('text-base font-medium', className)}
      {...props}
    />
  )
}

function InkDialogDescription({ className, ...props }: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="ink-dialog-description"
      className={cn('text-sm text-ink-text-muted', className)}
      {...props}
    />
  )
}

function InkDialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="ink-dialog-footer"
      className={cn('flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)}
      {...props}
    />
  )
}

export {
  InkDialog,
  InkDialogTrigger,
  InkDialogClose,
  InkDialogContent,
  InkDialogTitle,
  InkDialogDescription,
  InkDialogFooter,
}
