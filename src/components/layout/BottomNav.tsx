'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Scroll, MessageSquare, BookOpen, User } from 'lucide-react'
import { cn } from '@/lib/utils'

const items = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Home' },
  { href: '/knowledge-base', icon: BookOpen, label: 'Knowledge' },
  { href: '/resume', icon: Scroll, label: 'Resumes' },
  { href: '/mentor', icon: MessageSquare, label: 'Mentor' },
  { href: '/profile', icon: User, label: 'Profile' },
]

export function BottomNav() {
  const pathname = usePathname()

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-background border-t z-50">
      <div className="flex">
        {items.map((item) => {
          const active = pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex-1 flex flex-col items-center py-3 gap-1 text-xs font-medium transition-colors',
                active ? 'text-primary' : 'text-muted-foreground'
              )}
            >
              <item.icon className={cn('w-5 h-5', active && 'fill-current')} strokeWidth={active ? 2.5 : 1.5} />
              {item.label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
