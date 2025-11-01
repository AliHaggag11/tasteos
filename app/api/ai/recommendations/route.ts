import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'
import { generateRecommendations } from '@/lib/ai/gemini'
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

// Simple in-memory cache for recommendations (15 minutes TTL)
const recommendationCache = new Map<string, { data: any; expires: number }>()
const CACHE_TTL = 15 * 60 * 1000 // 15 minutes

export async function POST(request: Request) {
  try {
    let org = await getOrganization()
    
    const body = await request.json()
    const { customerPhone, customerEmail, cartItems = [] } = body
    
    // If no org from subdomain/auth and we have cart items, try to derive from menu item
    if (!org && cartItems.length > 0) {
      const supabase = getServiceClient()
      const firstItem = cartItems[0]
      
      // Try to find organization from menu item ID (if present)
      if (firstItem.id) {
        try {
          const { data: menuItem } = await supabase
            .from('menu_items')
            .select('organization_id')
            .eq('id', firstItem.id)
            .single()
          
          if (menuItem) {
            const { data: organization } = await supabase
              .from('organizations')
              .select('*')
              .eq('id', menuItem.organization_id)
              .single()
            
            if (organization) {
              org = organization
            }
          }
        } catch (error) {
          console.error('Error deriving organization from menu item:', error)
        }
      }
    }
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const supabase = getServiceClient()
    
    // Build context for recommendations
    const context: any = {
      currentCart: cartItems.map((item: any) => ({
        item: item.name || item.name_en,
        price: item.price,
      })),
    }
    
    // Fetch customer profile if phone/email provided
    if (customerPhone || customerEmail) {
      let customerQuery = supabase
        .from('customers')
        .select('*')
        .eq('organization_id', org.id)
      
      if (customerPhone) {
        customerQuery = customerQuery.eq('phone', customerPhone)
      } else if (customerEmail) {
        customerQuery = customerQuery.eq('email', customerEmail)
      }
      
      const { data: customer } = await customerQuery.maybeSingle()
      
      if (customer) {
        context.customerName = customer.name || customerPhone || customerEmail
        
        // Fetch order history for customer
        const { data: orders } = await supabase
          .from('orders')
          .select(`
            *,
            order_items (
              item_name
            )
          `)
          .eq('customer_id', customer.id)
          .eq('organization_id', org.id)
          .order('created_at', { ascending: false })
          .limit(10)
        
        if (orders && orders.length > 0) {
          context.orderHistory = orders.flatMap(order => 
            (order.order_items || []).map((item: any) => ({
              item: item.item_name,
              timestamp: order.created_at,
            }))
          )
        }
      }
    }
    
    // Fetch popular items for recommendations
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    
    const { data: popularItems } = await supabase
      .from('menu_analytics')
      .select(`
        orders,
        menu_items (
          name_en
        )
      `)
      .eq('organization_id', org.id)
      .gte('date', weekAgo.toISOString().split('T')[0])
      .order('orders', { ascending: false })
      .limit(10)
    
    if (popularItems && popularItems.length > 0) {
      context.popularItems = popularItems
        .filter(item => item.menu_items?.name_en)
        .map(item => ({
          item: item.menu_items.name_en,
          orders: item.orders || 0,
        }))
    }
    
    // Check cache
    const cacheKey = JSON.stringify({ orgId: org.id, customerPhone, customerEmail, cartItems })
    const cached = recommendationCache.get(cacheKey)
    
    if (cached && cached.expires > Date.now()) {
      return NextResponse.json(cached.data)
    }
    
    // Generate recommendations
    const recommendations = await generateRecommendations(context)
    
    // Cache the results
    recommendationCache.set(cacheKey, {
      data: recommendations,
      expires: Date.now() + CACHE_TTL,
    })
    
    // Clean old cache entries periodically
    if (recommendationCache.size > 100) {
      const now = Date.now()
      for (const [key, value] of recommendationCache.entries()) {
        if (value.expires < now) {
          recommendationCache.delete(key)
        }
      }
    }
    
    return NextResponse.json(recommendations)
  } catch (error) {
    console.error('Error generating recommendations:', error)
    return NextResponse.json({ 
      error: 'Failed to generate recommendations',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
