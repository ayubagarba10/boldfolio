'use client'

import * as React from 'react'
import { Dialog as SheetPrimitive } from '@base-ui/react/dialog'

import { cn } from '@/lib/utils'

function InkSheet({ ...props }: SheetPrimitive.Root.Props) {
  return <SheetPrimitive.Root data-slot="ink-sheet" {...props} />
}

function InkSheetTrigger({ ...props }: SheetPrimitive.Trigger.Props) {
  return <SheetPrimitive.Trigger data-slot="ink-sheet-trigger" {...props} />
}

function InkSheetClose({ ...props }: SheetPrimitive.Close.Props) {
  return <SheetPrimitive.Close data-slot="ink-sheet-close" {...props} />
}

/** Slides in from its own edge. Bottom sheets get a 32x4 grab handle. */
function InkSheetContent({
  className,
  children,
  side = 'bottom',
  ...props
}: SheetPrimitive.Popup.Props & { side?: 'top' | 'right' | 'bottom' | 'left' }) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Backdrop data-slot="ink-sheet-overlay" className="ink-overlay" />
      <SheetPrimitive.Popup
        data-slot="ink-sheet-content"
        data-side={side}
        className={cn('ink-sheet', className)}
        {...props}
      >
        {side === 'bottom' && <div className="ink-sheet-handle" aria-hidden="true" />}
        {children}
      </SheetPrimitive.Popup>
    </SheetPrimitive.Portal>
  )
}

export { InkSheet, InkSheetTrigger, InkSheetClose, InkSheetContent }
