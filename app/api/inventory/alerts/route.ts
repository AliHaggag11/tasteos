import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'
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

// GET alerts
export async function GET(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const { searchParams } = new URL(request.url)
    const branchId = searchParams.get('branch_id')
    const isResolved = searchParams.get('is_resolved')
    
    const supabase = getServiceClient()
    
    // First get branch IDs for this organization
    const { data: organizationBranches } = await supabase
      .from('branches')
      .select('id')
      .eq('organization_id', org.id)
    
    const branchIds = organizationBranches?.map(b => b.id) || []
    
    if (branchIds.length === 0) {
      return NextResponse.json({ alerts: [] })
    }
    
    let query = supabase
      .from('stock_alerts')
      .select(`
        *,
        branches (id, name),
        ingredients (
          id,
          name,
          unit,
          category
        )
      `)
      .in('branch_id', branchIds)
      .order('created_at', { ascending: false })
    
    if (branchId) {
      query = query.eq('branch_id', branchId)
    }
    
    if (isResolved !== null) {
      query = query.eq('is_resolved', isResolved === 'true')
    }
    
    const { data: alerts, error } = await query
    
    if (error) {
      console.error('Error fetching alerts:', error)
      return NextResponse.json({ error: 'Failed to fetch alerts' }, { status: 500 })
    }
    
    return NextResponse.json({ alerts: alerts || [] })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

