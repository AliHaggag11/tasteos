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
    
    // Get branch IDs for this organization
    const { data: organizationBranches } = await supabase
      .from('branches')
      .select('id')
      .eq('organization_id', org.id)
    
    const branchIds = organizationBranches?.map(b => b.id) || []
    
    if (branchIds.length === 0) {
      return NextResponse.json({ predictions: [] })
    }
    
    let stockQuery = supabase
      .from('stock_levels')
      .select(`
        *,
        ingredients (*)
      `)
      .in('branch_id', branchIds)
    
    if (branchId) {
      stockQuery = stockQuery.eq('branch_id', branchId)
    }
    
    const { data: stockLevels } = await stockQuery
    
    if (!stockLevels || stockLevels.length === 0) {
      return NextResponse.json({ predictions: [] })
    }
    
    // Get recipes to calculate consumption rates
    const ingredientIds = stockLevels.map(sl => sl.ingredient_id)
    const { data: recipes } = await supabase
      .from('item_ingredients')
      .select(`
        ingredient_id,
        quantity,
        menu_items!inner(id)
      `)
      .in('ingredient_id', ingredientIds)
    
    // Get order history (last 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    
    const { data: menuAnalytics } = await supabase
      .from('menu_analytics')
      .select('menu_item_id, orders')
      .gte('date', thirtyDaysAgo.toISOString().split('T')[0])
      .in('menu_item_id', recipes?.map(r => r.menu_items.id) || [])
    
    // Calculate daily consumption per ingredient
    const consumptionByIngredient: Record<string, number> = {}
    const menuItemOrders: Record<string, number> = {}
    
    // Sum orders per menu item
    menuAnalytics?.forEach(item => {
      if (!menuItemOrders[item.menu_item_id]) {
        menuItemOrders[item.menu_item_id] = 0
      }
      menuItemOrders[item.menu_item_id] += item.orders || 0
    })
    
    // Calculate ingredient consumption
    recipes?.forEach(recipe => {
      const dailyOrders = (menuItemOrders[recipe.menu_items.id] || 0) / 30
      if (!consumptionByIngredient[recipe.ingredient_id]) {
        consumptionByIngredient[recipe.ingredient_id] = 0
      }
      consumptionByIngredient[recipe.ingredient_id] += dailyOrders * recipe.quantity
    })
    
    // Generate predictions
    const predictions = stockLevels.map(stock => {
      const dailyConsumption = consumptionByIngredient[stock.ingredient_id] || 0.01 // Avoid division by zero
      const daysUntilEmpty = stock.current_quantity / dailyConsumption
      const daysUntilReorder = stock.reorder_point / dailyConsumption
      
      const today = new Date()
      const runoutDate = new Date(today)
      runoutDate.setDate(runoutDate.getDate() + Math.ceil(daysUntilEmpty))
      
      const reorderDate = new Date(today)
      reorderDate.setDate(reorderDate.getDate() + Math.ceil(daysUntilReorder))
      
      return {
        stock_level_id: stock.id,
        branch_id: stock.branch_id,
        ingredient: stock.ingredients,
        current_quantity: stock.current_quantity,
        reorder_point: stock.reorder_point,
        daily_consumption: dailyConsumption,
        days_until_empty: Math.ceil(daysUntilEmpty),
        days_until_reorder: Math.ceil(daysUntilReorder),
        estimated_runout_date: runoutDate.toISOString().split('T')[0],
        estimated_reorder_date: reorderDate.toISOString().split('T')[0],
        status: daysUntilEmpty < 7 ? 'critical' : daysUntilEmpty < 30 ? 'warning' : 'good',
      }
    })
    
    // Sort by days until empty
    predictions.sort((a, b) => a.days_until_empty - b.days_until_empty)
    
    return NextResponse.json({ predictions })
  } catch (error) {
    console.error('Error generating runout predictions:', error)
    return NextResponse.json({ error: 'Failed to generate predictions' }, { status: 500 })
  }
}

