'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard, FileText, BookOpen, Briefcase, Scroll,
  MessageSquare, User, Settings, LogOut, Menu,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import {
  InkSheet, InkSheetTrigger, InkSheetContent,
} from '@/components/ink/sheet'

const items = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Home' },
  { href: '/cv', icon: FileText, label: 'My CV' },
  { href: '/knowledge-base', icon: BookOpen, label: 'Knowledge' },
  { href: '/job-target', icon: Briefcase, label: 'Job Target' },
  { href: '/resume', icon: Scroll, label: 'Resumes' },
]

const moreItems = [
  { href: '/mentor', icon: MessageSquare, label: 'Mentor' },
  { href: '/profile', icon: User, label: 'Profile' },
  { href: '/settings', icon: Settings, label: 'LLM Settings' },
]

const slotBase =
  'relative flex min-h-12 min-w-11 flex-col items-center justify-center gap-1 px-1 text-center text-xs font-medium leading-[1.15] outline-none transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink-ring'

function ActiveBar() {
  return (
    <span
      aria-hidden="true"
      className="absolute left-1/2 top-0 h-[3px] w-5 -translate-x-1/2 rounded-ink-full bg-ink-primary"
    />
  )
}

export function BottomNav() {
  const pathname = usePathname()
  const router = useRouter()
  const [moreOpen, setMoreOpen] = useState(false)

  const moreActive = moreOpen || moreItems.some((item) => pathname.startsWith(item.href))

  async function handleSignOut() {
    setMoreOpen(false)
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
  }

  return (
    <nav
      className="max-[768px]:block hidden fixed bottom-0 left-0 right-0 z-50 border-t border-ink-border bg-ink-bg"
      style={{ height: 'var(--bottom-nav-height)', paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="grid h-16 grid-cols-6">
        {items.map((item) => {
          const active = pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(slotBase, active ? 'text-ink-text' : 'text-ink-secondary')}
            >
              {active && <ActiveBar />}
              <item.icon className="size-[22px] shrink-0" strokeWidth={active ? 2 : 1.5} />
              {item.label}
            </Link>
          )
        })}

        <InkSheet open={moreOpen} onOpenChange={setMoreOpen}>
          <InkSheetTrigger
            aria-expanded={moreOpen}
            className={cn(slotBase, moreActive ? 'text-ink-text' : 'text-ink-secondary')}
          >
            {moreActive && <ActiveBar />}
            <Menu className="size-[22px] shrink-0" strokeWidth={moreActive ? 2 : 1.5} />
          </InkSheetTrigger>
          <InkSheetContent side="bottom">
            <div className="py-2">
              {moreItems.map((item) => {
                const active = pathname.startsWith(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setMoreOpen(false)}
                    className={cn(
                      'flex h-12 items-center gap-3 px-4 text-sm font-medium outline-none transition-colors duration-150 ease-out hover:bg-ink-accent focus-visible:bg-ink-accent',
                      active ? 'text-ink-text' : 'text-ink-text-muted-on-surface'
                    )}
                  >
                    <item.icon className="size-5 shrink-0" />
                    {item.label}
                  </Link>
                )
              })}
              <div className="mt-2 border-t border-ink-border pt-2">
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex h-12 w-full items-center gap-3 px-4 text-sm font-medium text-ink-destructive outline-none transition-colors duration-150 ease-out hover:bg-ink-accent focus-visible:bg-ink-accent"
                >
                  <LogOut className="size-5 shrink-0" />
                  Sign out
                </button>
              </div>
            </div>
          </InkSheetContent>
        </InkSheet>
      </div>
    </nav>
  )
}
