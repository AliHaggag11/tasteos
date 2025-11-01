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

export async function GET(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const { searchParams } = new URL(request.url)
    const branchId = searchParams.get('branch_id')
    
    const supabase = getServiceClient()
    
    // Count total ingredients
    const { count: ingredientCount } = await supabase
      .from('ingredients')
      .select('*', { count: 'exact', head: true })
      .eq('organization_id', org.id)
    
    // Get branch IDs for this organization
    const { data: organizationBranches } = await supabase
      .from('branches')
      .select('id')
      .eq('organization_id', org.id)
    
    const branchIds = organizationBranches?.map(b => b.id) || []
    
    // Count low stock items
    let stockQuery = supabase
      .from('stock_levels')
      .select('*', { count: 'exact', head: true })
      .lte('current_quantity', supabase.raw('reorder_point'))
    
    if (branchId) {
      stockQuery = stockQuery.eq('branch_id', branchId)
    } else {
      stockQuery = stockQuery.in('branch_id', branchIds)
    }
    
    const { count: lowStockCount } = await stockQuery
    
    // Calculate total stock value (this would need a cost field - simplified for now)
    const { data: stockLevels } = await supabase
      .from('stock_levels')
      .select('current_quantity')
      .in('branch_id', branchIds)
    
    const totalStockValue = 0 // TODO: Calculate based on ingredient costs when available
    
    return NextResponse.json({
      stats: {
        totalIngredients: ingredientCount || 0,
        lowStockItems: lowStockCount || 0,
        totalStockValue,
      }
    })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

