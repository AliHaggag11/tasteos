import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'
import { getOrders, createOrder } from '@/lib/api/orders'
import { z } from 'zod'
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
    const status = searchParams.get('status')
    
    const orders = await getOrders(org.id, status || undefined)
    
    return NextResponse.json({ orders })
  } catch (error) {
    console.error('Error fetching orders:', error)
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 })
  }
}

// Custom UUID validator that accepts nil UUIDs (all zeros)
const uuidSchema = z.string().refine(
  (val) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val),
  { message: 'Invalid UUID' }
)

const createOrderSchema = z.object({
  branch_id: uuidSchema,
  customer_id: uuidSchema.optional(),
  table_id: z.string().optional(), // Allow string for table number (can be parsed later to UUID)
  order_type: z.enum(['dine-in', 'takeaway', 'delivery']),
  items: z.array(z.object({
    menu_item_id: uuidSchema,
    item_name: z.string(),
    quantity: z.number().int().positive(),
    price: z.number().positive(),
    modifiers: z.any().optional(),
  })).min(1, 'At least one item is required'),
  special_requests: z.string().optional(),
  customer_phone: z.string().optional(),
  customer_email: z.string().email().optional().or(z.literal('')),
  customer_name: z.string().optional(),
  points_redeemed: z.number().int().min(0).optional(),
  loyalty_card_id: uuidSchema.optional(),
})

export async function POST(request: Request) {
  try {
    let org = await getOrganization()
    
    const body = await request.json()
    
    // If no org from subdomain/auth, try to derive from menu items
    if (!org && body.items && body.items.length > 0) {
      const supabase = getServiceClient()
      const firstItem = body.items[0]
      
      // Try to find organization from menu item ID
      if (firstItem.menu_item_id) {
        try {
          const { data: menuItem } = await supabase
            .from('menu_items')
            .select('organization_id')
            .eq('id', firstItem.menu_item_id)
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
    
    console.log('Creating order for org:', org.id)
    console.log('Order data:', JSON.stringify(body, null, 2))
    
    const validatedData = createOrderSchema.parse(body)
    
    const order = await createOrder(org.id, validatedData)
    
    return NextResponse.json({ order }, { status: 201 })
  } catch (error) {
    console.error('Error caught:', error)
    console.error('Error type:', error?.constructor?.name)
    console.error('Is ZodError?', error instanceof z.ZodError)
    
    if (error instanceof z.ZodError) {
      console.error('Validation error:', JSON.stringify(error.errors, null, 2))
      return NextResponse.json({ 
        error: 'Validation failed',
        details: error.errors 
      }, { status: 400 })
    }
    console.error('Error creating order:', error)
    return NextResponse.json({ 
      error: 'Failed to create order',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

