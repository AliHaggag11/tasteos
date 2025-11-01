import { createClient as createServiceClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { getLoyaltyCard, createLoyaltyCard, addPoints, redeemPoints } from '@/lib/api/loyalty'
import { calculatePointsEarned } from '@/lib/api/loyalty-rules'

// Helper to get service role client for admin operations that bypass RLS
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

// Custom UUID validator that accepts nil UUIDs (all zeros)
const uuidSchema = z.string().refine(
  (val) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val),
  { message: 'Invalid UUID' }
)

const orderSchema = z.object({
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
  })),
  special_requests: z.string().optional(),
  customer_phone: z.string().optional(),
  customer_email: z.string().email().optional().or(z.literal('')),
  customer_name: z.string().optional(),
  points_redeemed: z.number().int().min(0).optional(),
  loyalty_card_id: uuidSchema.optional(),
})

export async function createOrder(organizationId: string, data: z.infer<typeof orderSchema>) {
  // Use service role client to bypass RLS (orders can be created by anyone, but we bypass for consistency)
  const supabase = getServiceClient()
  
  // If table_id is a string (table number), try to look kinaugt up the actual table_id UUID
  let tableId: string | null = null
  if (data.table_id) {
    // Check if it's already a UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    if (uuidRegex.test(data.table_id)) {
      tableId = data.table_id
    } else {
      // It's a table number string, try to find the table
      const { data: table } = await supabase
        .from('tables')
        .select('id')
        .eq('branch_id', data.branch_id)
        .eq('table_number', data.table_id)
        .maybeSingle()
      
      tableId = table?.id || null
    }
  }
  
  // Calculate totals
  const subtotal = data.items.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  const tax = subtotal * 0.14 // 14% VAT in Egypt
  // Points redemption: 100 points = 10 EGP discount
  const pointsDiscount = data.points_redeemed ? (data.points_redeemed / 100) * 10 : 0
  const total = Math.max(0, subtotal + tax - pointsDiscount)
  
  // Get or create customer profile
  let customerId: string | null = data.customer_id || null
  if (data.customer_phone || data.customer_email) {
    // Try to find existing customer
    let customerQuery = supabase
      .from('customers')
      .select('id, total_orders, total_spent')
      .eq('organization_id', organizationId)
    
    if (data.customer_phone) {
      customerQuery = customerQuery.eq('phone', data.customer_phone)
    } else if (data.customer_email) {
      customerQuery = customerQuery.eq('email', data.customer_email)
    }
    
    const { data: existingCustomer } = await customerQuery.maybeSingle()
    
    if (existingCustomer) {
      customerId = existingCustomer.id
    } else {
      // Create new customer
      const { data: newCustomer, error: customerError } = await supabase
        .from('customers')
        .insert({
          organization_id: organizationId,
          phone: data.customer_phone || null,
          email: data.customer_email || null,
          name: data.customer_name || null,
          total_orders: 0,
          total_spent: 0,
        })
        .select()
        .single()
      
      if (!customerError && newCustomer) {
        customerId = newCustomer.id
      }
    }
  }
  
  // Generate order number
  const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`
  
  // Create order
  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      organization_id: organizationId,
      branch_id: data.branch_id,
      customer_id: customerId,
      table_id: tableId,
      order_number: orderNumber,
      order_type: data.order_type,
      subtotal,
      tax,
      total,
      special_requests: data.special_requests,
      customer_phone: data.customer_phone,
      customer_email: data.customer_email,
      customer_name: data.customer_name,
      status: 'pending',
    })
    .select()
    .single()
  
  if (orderError) {
    console.error('Error creating order in DB:', orderError)
    console.error('Order data:', { organizationId, branch_id: data.branch_id, tableId, customerId })
    throw orderError
  }
  
  // Create order items
  const orderItems = data.items.map(item => ({
    order_id: order.id,
    menu_item_id: item.menu_item_id,
    item_name: item.item_name,
    quantity: item.quantity,
    price: item.price,
    total_price: item.price * item.quantity,
    modifiers: item.modifiers,
    special_requests: item.special_requests,
  }))
  
  const { error: itemsError } = await supabase
    .from('order_items')
    .insert(orderItems)
  
  if (itemsError) throw itemsError
  
  // Track analytics for each ordered item
  try {
    const today = new Date().toISOString().split('T')[0]
    for (const item of data.items) {
      // Upsert analytics record for today
      const { data: existing } = await supabase
        .from('menu_analytics')
        .select('*')
        .eq('organization_id', organizationId)
        .eq('menu_item_id', item.menu_item_id)
        .eq('date', today)
        .maybeSingle()
      
      const itemRevenue = item.price * item.quantity
      
      if (existing) {
        await supabase
          .from('menu_analytics')
          .update({
            orders: (existing.orders || 0) + item.quantity,
            revenue: Number(existing.revenue || 0) + itemRevenue,
          })
          .eq('id', existing.id)
      } else {
        await supabase
          .from('menu_analytics')
          .insert({
            organization_id: organizationId,
            menu_item_id: item.menu_item_id,
            date: today,
            views: 0,
            add_to_carts: 0,
            orders: item.quantity,
            revenue: itemRevenue,
          })
      }
    }
  } catch (analyticsError) {
    // Don't fail order creation if analytics fails
    console.error('Error tracking analytics:', analyticsError)
  }
  
  // Update customer profile statistics and award loyalty points
  if (customerId) {
    try {
      const { data: customer } = await supabase
        .from('customers')
        .select('total_orders, total_spent')
        .eq('id', customerId)
        .single()
      
      if (customer) {
        await supabase
          .from('customers')
          .update({
            total_orders: (customer.total_orders || 0) + 1,
            total_spent: Number(customer.total_spent || 0) + total,
            last_order_at: new Date().toISOString(),
          })
          .eq('id', customerId)
      }
      
      // Award loyalty points for completed order
      try {
        // Get or create loyalty card
        let loyaltyCard = await getLoyaltyCard(organizationId, customerId)
        if (!loyaltyCard) {
          loyaltyCard = await createLoyaltyCard(organizationId, customerId)
        }
        
        // Calculate points earned
        const pointsEarned = await calculatePointsEarned(organizationId, total)
        
        if (pointsEarned > 0 && loyaltyCard) {
          await addPoints(
            loyaltyCard.id,
            pointsEarned,
            `Points earned for order ${order.order_number}`,
            order.id
          )
        }
      } catch (loyaltyError) {
        // Don't fail order creation if loyalty fails
        console.error('Error awarding loyalty points:', loyaltyError)
      }
    } catch (error) {
      // Don't fail order creation if customer update fails
      console.error('Error updating customer profile:', error)
    }
  }
  
  return order
}

export async function getOrders(organizationId: string, status?: string) {
  // Use service role client to bypass RLS
  const supabase = getServiceClient()
  
  let query = supabase
    .from('orders')
    .select(`
      *,
      order_items (
        *,
        menu_items (
          name_en,
          image_url
        )
      ),
      customers (*),
      tables (*),
      branches (*)
    `)
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false })
  
  if (status) {
    query = query.eq('status', status)
  }
  
  const { data, error } = await query
  
  if (error) throw error
  return data
}

export async function updateOrderStatus(orderId: string, status: string) {
  // Use service role client to bypass RLS
  const supabase = getServiceClient()
  
  const { data, error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', orderId)
    .select()
    .single()
  
  if (error) throw error
  
  // If order is completed, deduct inventory
  if (status === 'completed' && data) {
    try {
      await deductInventoryForOrder(orderId, data.branch_id)
    } catch (inventoryError) {
      // Log error but don't fail order update
      console.error('Error deducting inventory:', inventoryError)
    }
  }
  
  return data
}

// Deduct inventory when an order is completed
async function deductInventoryForOrder(orderId: string, branchId: string) {
  const supabase = getServiceClient()
  
  // Get order items with menu item details
  const { data: orderItems, error: itemsError } = await supabase
    .from('order_items')
    .select('*, menu_items(id)')
    .eq('order_id', orderId)
  
  if (itemsError) throw itemsError
  if (!orderItems || orderItems.length === 0) return
  
  // Get recipe for each menu item and deduct ingredients
  for (const item of orderItems) {
    const { data: recipes } = await supabase
      .from('item_ingredients')
      .select('ingredient_id, quantity')
      .eq('menu_item_id', item.menu_item_id)
    
    if (!recipes || recipes.length === 0) continue
    
    // Deduct ingredients based on recipe and order quantity
    for (const recipe of recipes) {
      const quantityToDeduct = recipe.quantity * item.quantity
      
      // Get current stock level
      const { data: stockLevel } = await supabase
        .from('stock_levels')
        .select('current_quantity')
        .eq('branch_id', branchId)
        .eq('ingredient_id', recipe.ingredient_id)
        .single()
      
      if (!stockLevel) {
        console.warn(`No stock level found for ingredient ${recipe.ingredient_id} in branch ${branchId}`)
        continue
      }
      
      // Update stock
      const newQuantity = Math.max(0, stockLevel.current_quantity - quantityToDeduct)
      
      await supabase
        .from('stock_levels')
        .update({
          current_quantity: newQuantity,
          last_updated: new Date().toISOString(),
        })
        .eq('branch_id', branchId)
        .eq('ingredient_id', recipe.ingredient_id)
      
      // Check if below reorder point and create alert if needed
      const { data: fullStockLevel } = await supabase
        .from('stock_levels')
        .select('reorder_point')
        .eq('branch_id', branchId)
        .eq('ingredient_id', recipe.ingredient_id)
        .single()
      
      if (fullStockLevel && newQuantity <= fullStockLevel.reorder_point) {
        // Check if alert already exists
        const { data: existingAlert } = await supabase
          .from('stock_alerts')
          .select('id')
          .eq('branch_id', branchId)
          .eq('ingredient_id', recipe.ingredient_id)
          .eq('is_resolved', false)
          .maybeSingle()
        
        if (!existingAlert) {
          // Create alert
          await supabase
            .from('stock_alerts')
            .insert({
              branch_id: branchId,
              ingredient_id: recipe.ingredient_id,
              alert_type: 'low_stock',
              message: `Stock level is below reorder point (${newQuantity} remaining)`,
            })
        }
      }
    }
  }
}

export async function getOrderById(orderId: string) {
  // Use service role client to bypass RLS
  const supabase = getServiceClient()
  
  const { data, error } = await supabase
    .from('orders')
    .select(`
      *,
      order_items (
        *,
        menu_items (*)
      ),
      customers (*),
      tables (*),
      branches (*)
    `)
    .eq('id', orderId)
    .single()
  
  if (error) throw error
  return data
}

