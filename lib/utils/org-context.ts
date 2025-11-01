import { createClient } from '@/lib/supabase/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { headers } from 'next/headers'

// Helper to get service role client for admin operations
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

export async function getOrgContext() {
  const headersList = await headers()
  const subdomain = headersList.get('x-subdomain') || ''
  const orgId = headersList.get('x-org-id') || ''
  const routeType = headersList.get('x-route-type') || ''
  
  return {
    subdomain,
    orgId,
    routeType: routeType as 'landing' | 'app' | 'tenant',
  }
}

export async function getOrganization() {
  const context = await getOrgContext()
  const supabase = await createClient()
  
  // If we have org-id from subdomain (tenant route), use it
  if (context.orgId) {
    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('id', context.orgId)
      .single()
    
    if (error) {
      console.error('Error fetching organization:', error)
      return null
    }
    
    return data
  }
  
  // For app routes, get organization from user's membership
  const {
    data: { user },
  } = await supabase.auth.getUser()
  
  if (!user) {
    return null
  }
  
  // Get user's organization membership
  // Use service role client to bypass RLS for this query (circular dependency issue)
  // This is safe because we're only querying the user's own membership
  let membership
  try {
    const serviceClient = getServiceClient()
    const { data, error: membershipError } = await serviceClient
      .from('organization_members')
      .select('organization_id')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle()
    
    if (membershipError) {
      console.error('Error fetching membership:', membershipError)
      return null
    }
    
    membership = data
    
    if (!membership) {
      console.error('No organization membership found for user:', user.id)
      return null
    }
  } catch (error) {
    console.error('Error getting service client or fetching membership:', error)
    return null
  }
  
  // Fetch the organization using service role client to bypass RLS
  try {
    const serviceClient = getServiceClient()
    const { data: org, error } = await serviceClient
      .from('organizations')
      .select('*')
      .eq('id', membership.organization_id)
      .single()
    
    if (error) {
      console.error('Error fetching organization from membership:', error)
      return null
    }
    
    return org
  } catch (error) {
    console.error('Error getting service client or fetching organization:', error)
    return null
  }
}

