import { Sidebar } from '@/components/layout/Sidebar'
import { BottomNav } from '@/components/layout/BottomNav'
import { IdleTimer } from '@/components/layout/IdleTimer'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <IdleTimer />
      <Sidebar />
      <main className="flex-1 overflow-y-auto pb-[var(--bottom-nav-height)] min-[769px]:pb-0">
        {children}
      </main>
      <BottomNav />
    </div>
  )
}
