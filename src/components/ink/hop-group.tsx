'use client'

import { useRef, useState } from 'react'

import { cn } from '@/lib/utils'

/**
 * Selection hop. Wrap a row of controls and mark each with `data-hop`. One highlight
 * slides to whichever control is hovered or focused, and that control's icon hops up.
 */
export function HopGroup({ className, children }: { className?: string; children: React.ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ x: 0, y: 0, w: 0, h: 0 })
  const [visible, setVisible] = useState(false)
  const lastRef = useRef<HTMLElement | null>(null)

  function moveTo(target: EventTarget | null) {
    const el = (target as HTMLElement | null)?.closest?.('[data-hop]') as HTMLElement | null
    if (!el || !rootRef.current?.contains(el)) return
    setBox({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight })
    setVisible(true)
    if (lastRef.current !== el) {
      lastRef.current = el
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        el.firstElementChild?.animate(
          [
            { transform: 'translateY(0)' },
            { transform: 'translateY(-3px)' },
            { transform: 'translateY(0)' },
          ],
          { duration: 280, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
        )
      }
    }
  }

  function leave() {
    lastRef.current = null
    setVisible(false)
  }

  return (
    <div
      ref={rootRef}
      className={cn('ink-hop', className)}
      onPointerOver={(e) => moveTo(e.target)}
      onPointerLeave={leave}
      onFocusCapture={(e) => moveTo(e.target)}
      onBlurCapture={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node | null)) leave()
      }}
    >
      <span
        aria-hidden="true"
        className="ink-hop-highlight"
        data-visible={visible ? '' : undefined}
        style={{ transform: `translate(${box.x}px, ${box.y}px)`, width: box.w, height: box.h }}
      />
      {children}
    </div>
  )
}
