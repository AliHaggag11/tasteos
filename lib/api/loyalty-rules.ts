import { createClient as createServiceClient } from '@supabase/supabase-js'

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

export async function getActiveLoyaltyRule(organizationId: string) {
  const supabase = getServiceClient()
  
  const { data, error } = await supabase
    .from('loyalty_rules')
    .select('*')
    .eq('organization_id', organizationId)
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  
  if (error) throw error
  return data
}

export async function calculatePointsEarned(organizationId: string, orderTotal: number): Promise<number> {
  const rule = await getActiveLoyaltyRule(organizationId)
  
  if (!rule) {
    // Default: 1 point per dollar
    return Math.floor(orderTotal)
  }
  
  // Calculate points based on points_per_dollar
  return Math.floor(orderTotal * Number(rule.points_per_dollar))
}

