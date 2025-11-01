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

const purchaseOrderItemSchema = z.object({
  ingredient_id: z.string().uuid(),
  quantity: z.number().positive(),
  unit_price: z.number().nonnegative(),
})

const purchaseOrderSchema = z.object({
  branch_id: z.string().uuid(),
  supplier: z.string().optional(),
  notes: z.string().optional(),
  expected_delivery_date: z.string().optional(),
  items: z.array(purchaseOrderItemSchema).min(1),
})

export async function GET(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const { searchParams } = new URL(request.url)
    const branchId = searchParams.get('branch_id')
    const status = searchParams.get('status')
    
    const supabase = getServiceClient()
    
    // Get branch IDs for this organization
    const { data: organizationBranches } = await supabase
      .from('branches')
      .select('id')
      .eq('organization_id', org.id)
    
    const branchIds = organizationBranches?.map(b => b.id) || []
    
    let query = supabase
      .from('purchase_orders')
      .select(`
        *,
        branches (id, name),
        purchase_order_items (
          *,
          ingredients (
            id,
            name,
            unit
          )
        )
      `)
      .in('branch_id', branchIds)
      .order('created_at', { ascending: false })
    
    if (branchId) {
      query = query.eq('branch_id', branchId)
    }
    
    if (status) {
      query = query.eq('status', status)
    }
    
    const { data: purchaseOrders, error } = await query
    
    if (error) {
      console.error('Error fetching purchase orders:', error)
      return NextResponse.json({ error: 'Failed to fetch purchase orders' }, { status: 500 })
    }
    
    return NextResponse.json({ purchaseOrders: purchaseOrders || [] })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const validatedData = purchaseOrderSchema.parse(body)
    
    const supabase = getServiceClient()
    
    // Generate PO number
    const poNumber = `PO-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`
    
    // Calculate total amount
    const totalAmount = validatedData.items.reduce(
      (sum, item) => sum + (item.quantity * item.unit_price),
      0
    )
    
    // Create purchase order
    const { data: purchaseOrder, error: poError } = await supabase
      .from('purchase_orders')
      .insert({
        organization_id: org.id,
        branch_id: validatedData.branch_id,
        po_number: poNumber,
        supplier: validatedData.supplier || null,
        notes: validatedData.notes || null,
        expected_delivery_date: validatedData.expected_delivery_date || null,
        total_amount: totalAmount,
        status: 'draft',
      })
      .select()
      .single()
    
    if (poError) {
      console.error('Error creating purchase order:', poError)
      return NextResponse.json({ error: 'Failed to create purchase order' }, { status: 500 })
    }
    
    // Create purchase order items
    const poItems = validatedData.items.map(item => ({
      purchase_order_id: purchaseOrder.id,
      ingredient_id: item.ingredient_id,
      quantity: item.quantity,
      unit_price: item.unit_price,
      total_price: item.quantity * item.unit_price,
    }))
    
    const { data: items, error: itemsError } = await supabase
      .from('purchase_order_items')
      .insert(poItems)
      .select(`
        *,
        ingredients (*)
      `)
    
    if (itemsError) {
      console.error('Error creating purchase order items:', itemsError)
      return NextResponse.json({ error: 'Failed to create purchase order items' }, { status: 500 })
    }
    
    // Return complete purchase order with items
    const { data: completePO } = await supabase
      .from('purchase_orders')
      .select(`
        *,
        branches (id, name),
        purchase_order_items (
          *,
          ingredients (*)
        )
      `)
      .eq('id', purchaseOrder.id)
      .single()
    
    return NextResponse.json({ purchaseOrder: completePO }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error creating purchase order:', error)
    return NextResponse.json({ error: 'Failed to create purchase order' }, { status: 500 })
  }
}

const updatePOSchema = z.object({
  id: z.string().uuid(),
  status: z.string().optional(),
  notes: z.string().optional(),
  actual_delivery_date: z.string().optional(),
})

export async function PATCH(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const validatedData = updatePOSchema.parse(body)
    const { id, ...updateData } = validatedData
    
    const supabase = getServiceClient()
    
    const updatePayload: any = {}
    if (updateData.status) updatePayload.status = updateData.status
    if (updateData.notes !== undefined) updatePayload.notes = updateData.notes
    if (updateData.actual_delivery_date) updatePayload.actual_delivery_date = updateData.actual_delivery_date
    
    const { data: purchaseOrder, error } = await supabase
      .from('purchase_orders')
      .update(updatePayload)
      .eq('id', id)
      .eq('organization_id', org.id)
      .select(`
        *,
        branches (id, name),
        purchase_order_items (
          *,
          ingredients (*)
        )
      `)
      .single()
    
    if (error) {
      console.error('Error updating purchase order:', error)
      return NextResponse.json({ error: 'Failed to update purchase order' }, { status: 500 })
    }
    
    return NextResponse.json({ purchaseOrder })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error updating purchase order:', error)
    return NextResponse.json({ error: 'Failed to update purchase order' }, { status: 500 })
  }
}

