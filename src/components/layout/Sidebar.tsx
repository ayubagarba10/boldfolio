'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, FileText, BookOpen, Briefcase, Scroll,
  MessageSquare, User, Settings, LogOut
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { Logo } from '@/components/ink/logo'

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/cv', icon: FileText, label: 'My CV' },
  { href: '/knowledge-base', icon: BookOpen, label: 'Knowledge Base' },
  { href: '/job-target', icon: Briefcase, label: 'Job Target' },
  { href: '/resume', icon: Scroll, label: 'Resumes' },
  { href: '/mentor', icon: MessageSquare, label: 'AI Mentor' },
]

const bottomItems = [
  { href: '/profile', icon: User, label: 'Profile' },
  { href: '/settings', icon: Settings, label: 'LLM Settings' },
]

const itemBase =
  'flex h-10 w-full items-center gap-3 rounded-ink-md px-3 text-sm font-medium outline-none transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-ink-ring focus-visible:ring-offset-2 focus-visible:ring-offset-ink-sidebar'
const itemActive = 'bg-ink-primary text-ink-on-primary hover:bg-ink-primary-hover'
const itemInactive = 'text-ink-text-muted-on-surface hover:bg-ink-accent-strong hover:text-ink-text'

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
  }

  function renderItem(item: { href: string; icon: typeof User; label: string }) {
    const active = pathname.startsWith(item.href)
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? 'page' : undefined}
        className={cn(itemBase, active ? itemActive : itemInactive)}
      >
        <item.icon className="size-[18px] shrink-0" />
        {item.label}
      </Link>
    )
  }

  return (
    <aside className="hidden min-[769px]:flex flex-col w-56 border-r border-ink-border bg-ink-sidebar h-screen sticky top-0 shrink-0">
      {/* Logo */}
      <div className="flex h-16 shrink-0 items-center border-b border-ink-border px-4">
        <Logo nameClassName="font-bold text-base" />
      </div>

      {/* Main nav */}
      <nav className="flex-1 px-2 py-4 flex flex-col gap-1 overflow-y-auto">
        {navItems.map(renderItem)}
      </nav>

      {/* Bottom nav */}
      <div className="px-2 py-4 border-t border-ink-border flex flex-col gap-1">
        {bottomItems.map(renderItem)}
        <div className="mt-2 border-t border-ink-border pt-3">
          <button
            type="button"
            onClick={handleSignOut}
            className={cn(itemBase, itemInactive)}
          >
            <LogOut className="size-[18px] shrink-0" />
            Sign out
          </button>
        </div>
      </div>
    </aside>
  )
}
