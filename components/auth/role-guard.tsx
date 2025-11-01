import { redirect } from 'next/navigation'
import { getOrganization } from '@/lib/utils/org-context'
import { hasAccess } from '@/lib/utils/auth'

interface RoleGuardProps {
  children: React.ReactNode
  requiredRole?: 'owner' | 'manager' | 'staff'
}

export async function RoleGuard({ children, requiredRole = 'staff' }: RoleGuardProps) {
  const org = await getOrganization()
  
  if (!org) {
    redirect('/app')
  }
  
  const access = await hasAccess(org.id, requiredRole)
  
  if (!access) {
    redirect('/app?error=insufficient_permissions')
  }
  
  return <>{children}</>
}

