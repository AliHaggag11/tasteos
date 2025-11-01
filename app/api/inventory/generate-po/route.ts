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

// Generate purchase order from low stock alerts or AI recommendations
export async function POST(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const { branch_id, alert_ids, use_ai_suggestions } = await request.json()
    
    if (!branch_id) {
      return NextResponse.json({ error: 'branch_id is required' }, { status: 400 })
    }
    
    const supabase = getServiceClient()
    
    let itemsToOrder: Array<{
      ingredient_id: string
      ingredient: any
      recommended_quantity: number
      unit_price: number
    }> = []
    
    if (use_ai_suggestions) {
      // Get all low stock items and generate AI recommendations
      const { data: alerts } = await supabase
        .from('stock_alerts')
        .select(`
          *,
          ingredients (*)
        `)
        .eq('branch_id', branch_id)
        .eq('is_resolved', false)
      
      if (alerts && alerts.length > 0) {
        // Generate recommendations for each alert
        for (const alert of alerts) {
          const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/inventory/ai-reorder`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ingredient_id: alert.ingredient_id,
              branch_id: branch_id,
            }),
          })
          
          if (res.ok) {
            const data = await res.json()
            itemsToOrder.push({
              ingredient_id: alert.ingredient_id,
              ingredient: alert.ingredients,
              recommended_quantity: data.suggestion.recommended_quantity,
              unit_price: alert.ingredients.avg_cost_per_unit || 0,
            })
          }
        }
      }
    } else if (alert_ids && alert_ids.length > 0) {
      // Generate from specific alerts
      const { data: alerts } = await supabase
        .from('stock_alerts')
        .select(`
          *,
          ingredients (*)
        `)
        .in('id', alert_ids)
        .eq('branch_id', branch_id)
      
      if (alerts && alerts.length > 0) {
        // Get stock levels to calculate recommended quantity
        for (const alert of alerts) {
          const { data: stockLevel } = await supabase
            .from('stock_levels')
            .select('*')
            .eq('branch_id', branch_id)
            .eq('ingredient_id', alert.ingredient_id)
            .single()
          
          if (stockLevel) {
            const recommendedQuantity = Math.max(
              stockLevel.par_level - stockLevel.current_quantity,
              stockLevel.reorder_point * 2
            )
            
            itemsToOrder.push({
              ingredient_id: alert.ingredient_id,
              ingredient: alert.ingredients,
              recommended_quantity: recommendedQuantity,
              unit_price: stockLevel.ingredients?.avg_cost_per_unit || 0,
            })
          }
        }
      }
    }
    
    if (itemsToOrder.length === 0) {
      return NextResponse.json({ error: 'No items to order' }, { status: 400 })
    }
    
    return NextResponse.json({ items: itemsToOrder })
  } catch (error) {
    console.error('Error generating purchase order:', error)
    return NextResponse.json({ error: 'Failed to generate purchase order' }, { status: 500 })
  }
}

