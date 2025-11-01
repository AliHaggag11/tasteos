import { redirect } from 'next/navigation'
import { getUser } from '@/lib/utils/auth'
import { getOrganization } from '@/lib/utils/org-context'
import DashboardHeader from '@/components/layout/dashboard-header'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getUser()
  
  if (!user) {
    redirect('/login')
  }

  // Verify user has organization membership
  const org = await getOrganization()
  if (!org) {
    // If no org context, allow them to see the app page which has signup options
    // But for other dashboard routes, they need an org
    return <>{children}</>
  }

  return (
    <div className="flex min-h-screen flex-col">
      <DashboardHeader />
      <main className="flex-1">
        {children}
      </main>
    </div>
  )
}

