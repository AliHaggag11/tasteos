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

export async function POST(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const { ingredient_id, branch_id } = await request.json()
    
    if (!ingredient_id || !branch_id) {
      return NextResponse.json({ error: 'ingredient_id and branch_id are required' }, { status: 400 })
    }
    
    const supabase = getServiceClient()
    
    // Get stock level and ingredient details
    const { data: stockLevel } = await supabase
      .from('stock_levels')
      .select(`
        *,
        ingredients (*),
        branches (*)
      `)
      .eq('branch_id', branch_id)
      .eq('ingredient_id', ingredient_id)
      .single()
    
    if (!stockLevel) {
      return NextResponse.json({ error: 'Stock level not found' }, { status: 404 })
    }
    
    // Get order history for this ingredient (last 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    
    // Get recipes that use this ingredient
    const { data: menuItems } = await supabase
      .from('item_ingredients')
      .select(`
        quantity,
        menu_items!inner(id, name_en, name_ar)
      `)
      .eq('ingredient_id', ingredient_id)
    
    // Get order stats for these menu items
    const menuItemIds = menuItems?.map(mi => mi.menu_items.id) || []
    let avgDailyConsumption = 0
    
    if (menuItemIds.length > 0) {
      const { data: orderStats } = await supabase
        .from('menu_analytics')
        .select('orders')
        .gte('date', thirtyDaysAgo.toISOString().split('T')[0])
        .in('menu_item_id', menuItemIds)
      
      const totalOrders = orderStats?.reduce((sum, stat) => sum + (stat.orders || 0), 0) || 0
      const avgDailyOrders = totalOrders / 30
      
      // Calculate average daily consumption based on recipes
      for (const menuItem of menuItems || []) {
        avgDailyConsumption += avgDailyOrders * menuItem.quantity
      }
    }
    
    const currentStock = stockLevel.current_quantity
    const reorderPoint = stockLevel.reorder_point
    const parLevel = stockLevel.par_level
    
    // Calculate recommended reorder quantity
    const daysUntilReorder = reorderPoint > 0 ? currentStock / avgDailyConsumption : 30
    const daysToParLevel = parLevel / avgDailyConsumption || 30
    const recommendedQuantity = Math.max(parLevel - currentStock, reorderPoint * 2)
    
    const suggestion = {
      recommended_quantity: Math.ceil(recommendedQuantity),
      lead_time_days: 3,
      explanation: `Based on average daily consumption of ${avgDailyConsumption.toFixed(2)} ${stockLevel.ingredients.unit}, we recommend ordering ${Math.ceil(recommendedQuantity)} ${stockLevel.ingredients.unit} to reach par level of ${parLevel} ${stockLevel.ingredients.unit}.`,
      warnings: daysUntilReorder < 7 ? ['Stock is critically low and will run out soon!'] : [],
      estimated_days_remaining: Math.ceil(daysUntilReorder),
    }
    
    return NextResponse.json({ suggestion })
  } catch (error) {
    console.error('Error generating reorder suggestion:', error)
    return NextResponse.json({ error: 'Failed to generate reorder suggestion' }, { status: 500 })
  }
}

