import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'
import { getOrders, createOrder } from '@/lib/api/orders'
import { z } from 'zod'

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

const createOrderSchema = z.object({
  branch_id: z.string().uuid(),
  customer_id: z.string().uuid().optional(),
  table_id: z.string().optional(), // Allow string for table number (can be parsed later to UUID)
  order_type: z.enum(['dine-in', 'takeaway', 'delivery']),
  items: z.array(z.object({
    menu_item_id: z.string().uuid(),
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
  loyalty_card_id: z.string().uuid().optional(),
})

export async function POST(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const validatedData = createOrderSchema.parse(body)
    
    const order = await createOrder(org.id, validatedData)
    
    return NextResponse.json({ order }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Validation error:', error.errors)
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

