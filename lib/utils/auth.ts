import { createClient } from '@/lib/supabase/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'

// Helper to get service role client for admin operations that bypass RLS
function getServiceClient() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set')
  }
  return createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
}

export async function getUser() {
  const supabase = await createClient()
  
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()
  
  if (error) {
    return null
  }
  
  return user
}

export async function getUserMembership(orgId: string) {
  const user = await getUser()
  if (!user) return null
  
  // Use service role client to bypass RLS (safe since we're checking user's own membership)
  const supabase = getServiceClient()
  const { data, error } = await supabase
    .from('organization_members')
    .select('*')
    .eq('organization_id', orgId)
    .eq('user_id', user.id)
    .single()
  
  if (error) {
    console.error('Error fetching membership:', error)
    return null
  }
  
  return data
}

export async function hasAccess(orgId: string, requiredRole: 'owner' | 'manager' | 'staff' = 'staff') {
  const membership = await getUserMembership(orgId)
  if (!membership) return false
  
  const roleHierarchy = { owner: 3, manager: 2, staff: 1 }
  const userRoleLevel = roleHierarchy[membership.role as keyof typeof roleHierarchy]
  const requiredRoleLevel = roleHierarchy[requiredRole]
  
  return userRoleLevel >= requiredRoleLevel
}

