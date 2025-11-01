import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { z } from 'zod'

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

const trackEventSchema = z.object({
  menu_item_id: z.string().uuid(),
  event_type: z.enum(['view', 'add_to_cart', 'order']),
  quantity: z.number().int().positive().optional(),
  revenue: z.number().optional(),
})

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const validatedData = trackEventSchema.parse(body)
    const { menu_item_id, event_type, quantity = 1, revenue = 0 } = validatedData
    
    // Try to get organization from context first
    let org = await getOrganization()
    
    // If no org from context (public menu routes), get it from menu_item_id
    if (!org && menu_item_id) {
      const supabase = getServiceClient()
      const { data: menuItem, error: menuError } = await supabase
        .from('menu_items')
        .select('organization_id')
        .eq('id', menu_item_id)
        .single()
      
      if (menuError) {
        console.error('Error fetching menu item:', menuError)
        return NextResponse.json({ error: 'Menu item not found' }, { status: 404 })
      }
      
      if (menuItem) {
        const { data: organization, error: orgError } = await supabase
          .from('organizations')
          .select('*')
          .eq('id', menuItem.organization_id)
          .single()
        
        if (orgError) {
          console.error('Error fetching organization:', orgError)
          return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
        }
        
        org = organization
      }
    }
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const supabase = getServiceClient()
    const today = new Date().toISOString().split('T')[0]
    
    // Upsert analytics record for today
    const { data: existing } = await supabase
      .from('menu_analytics')
      .select('*')
      .eq('organization_id', org.id)
      .eq('menu_item_id', menu_item_id)
      .eq('date', today)
      .maybeSingle()
    
    const updates: any = {}
    
    if (event_type === 'view') {
      updates.views = (existing?.views || 0) + 1
    } else if (event_type === 'add_to_cart') {
      updates.add_to_carts = (existing?.add_to_carts || 0) + quantity
    } else if (event_type === 'order') {
      updates.orders = (existing?.orders || 0) + quantity
      updates.revenue = (Number(existing?.revenue || 0)) + revenue
    }
    
    if (existing) {
      await supabase
        .from('menu_analytics')
        .update(updates)
        .eq('id', existing.id)
    } else {
      await supabase
        .from('menu_analytics')
        .insert({
          organization_id: org.id,
          menu_item_id,
          date: today,
          views: event_type === 'view' ? 1 : 0,
          add_to_carts: event_type === 'add_to_cart' ? quantity : 0,
          orders: event_type === 'order' ? quantity : 0,
          revenue: event_type === 'order' ? revenue : 0,
        })
    }
    
    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error tracking analytics:', error)
    return NextResponse.json({ error: 'Failed to track analytics' }, { status: 500 })
  }
}

