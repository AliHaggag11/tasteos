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

const availabilitySchema = z.object({
  menu_item_id: z.string().uuid(),
  is_available: z.boolean(),
  price_override: z.number().positive().optional(),
})

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const supabase = getServiceClient()
    
    // Verify branch belongs to organization
    const { data: branch } = await supabase
      .from('branches')
      .select('id')
      .eq('id', id)
      .eq('organization_id', org.id)
      .single()
    
    if (!branch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 })
    }
    
    // Get all menu items with their availability overrides
    const { data: menuItems, error: itemsError } = await supabase
      .from('menu_items')
      .select(`
        *,
        categories (
          id,
          name_en,
          name_ar
        )
      `)
      .eq('organization_id', org.id)
      .order('display_order')
    
    if (itemsError) {
      console.error('Error fetching menu items:', itemsError)
      return NextResponse.json({ error: 'Failed to fetch menu items' }, { status: 500 })
    }
    
    // Get branch-specific availability overrides
    const { data: overrides, error: overridesError } = await supabase
      .from('branch_item_availability')
      .select('*')
      .eq('branch_id', id)
    
    if (overridesError) {
      console.error('Error fetching overrides:', overridesError)
      return NextResponse.json({ error: 'Failed to fetch availability' }, { status: 500 })
    }
    
    // Create a map of overrides
    const overrideMap = new Map(
      overrides?.map(o => [o.menu_item_id, o]) || []
    )
    
    // Combine menu items with their override data
    const itemsWithAvailability = menuItems?.map(item => {
      const override = overrideMap.get(item.id)
      return {
        ...item,
        branch_availability: override
          ? {
              is_available: override.is_available,
              price_override: override.price_override,
            }
          : null,
        effective_available: override ? override.is_available : item.is_available,
        effective_price: override?.price_override || item.price,
      }
    }) || []
    
    return NextResponse.json({ items: itemsWithAvailability })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const validatedData = availabilitySchema.parse(body)
    
    const supabase = getServiceClient()
    
    // Verify branch belongs to organization
    const { data: branch } = await supabase
      .from('branches')
      .select('id')
      .eq('id', id)
      .eq('organization_id', org.id)
      .single()
    
    if (!branch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 })
    }
    
    // Verify menu item belongs to organization
    const { data: menuItem } = await supabase
      .from('menu_items')
      .select('id')
      .eq('id', validatedData.menu_item_id)
      .eq('organization_id', org.id)
      .single()
    
    if (!menuItem) {
      return NextResponse.json({ error: 'Menu item not found' }, { status: 404 })
    }
    
    // Upsert the availability override
    const { data: availability, error } = await supabase
      .from('branch_item_availability')
      .upsert({
        branch_id: id,
        menu_item_id: validatedData.menu_item_id,
        is_available: validatedData.is_available,
        price_override: validatedData.price_override || null,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'branch_id,menu_item_id',
      })
      .select()
      .single()
    
    if (error) {
      console.error('Error creating availability:', error)
      return NextResponse.json({ error: 'Failed to update availability' }, { status: 500 })
    }
    
    return NextResponse.json({ availability }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

const updateAvailabilitySchema = availabilitySchema.extend({
  id: z.string().uuid(),
})

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: branchId } = await params
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const validatedData = updateAvailabilitySchema.parse(body)
    
    const { id, ...updateData } = validatedData
    
    const supabase = getServiceClient()
    
    // Verify branch belongs to organization
    const { data: branch } = await supabase
      .from('branches')
      .select('id')
      .eq('id', branchId)
      .eq('organization_id', org.id)
      .single()
    
    if (!branch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 })
    }
    
    const { data: availability, error } = await supabase
      .from('branch_item_availability')
      .update({
        is_available: updateData.is_available,
        price_override: updateData.price_override || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('branch_id', branchId)
      .select()
      .single()
    
    if (error) {
      console.error('Error updating availability:', error)
      return NextResponse.json({ error: 'Failed to update availability' }, { status: 500 })
    }
    
    return NextResponse.json({ availability })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const { searchParams } = new URL(request.url)
    const menuItemId = searchParams.get('menu_item_id')
    
    if (!menuItemId) {
      return NextResponse.json({ error: 'menu_item_id is required' }, { status: 400 })
    }
    
    const supabase = getServiceClient()
    
    // Verify branch belongs to organization
    const { data: branch } = await supabase
      .from('branches')
      .select('id')
      .eq('id', id)
      .eq('organization_id', org.id)
      .single()
    
    if (!branch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 })
    }
    
    const { error } = await supabase
      .from('branch_item_availability')
      .delete()
      .eq('branch_id', id)
      .eq('menu_item_id', menuItemId)
    
    if (error) {
      console.error('Error deleting availability:', error)
      return NextResponse.json({ error: 'Failed to delete availability' }, { status: 500 })
    }
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

