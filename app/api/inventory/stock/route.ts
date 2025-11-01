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

const stockLevelSchema = z.object({
  branch_id: z.string().uuid(),
  ingredient_id: z.string().uuid(),
  current_quantity: z.number().nonnegative(),
  par_level: z.number().nonnegative(),
  reorder_point: z.number().nonnegative(),
})

// GET stock levels
export async function GET(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const { searchParams } = new URL(request.url)
    const branchId = searchParams.get('branch_id')
    
    const supabase = getServiceClient()
    
    // First get branch IDs for this organization
    const { data: organizationBranches } = await supabase
      .from('branches')
      .select('id')
      .eq('organization_id', org.id)
    
    const branchIds = organizationBranches?.map(b => b.id) || []
    
    if (branchIds.length === 0) {
      return NextResponse.json({ stockLevels: [] })
    }
    
    let query = supabase
      .from('stock_levels')
      .select(`
        *,
        branches (id, name),
        ingredients (
          id,
          name,
          unit,
          category,
          supplier
        )
      `)
      .in('branch_id', branchIds)
    
    if (branchId) {
      query = query.eq('branch_id', branchId)
    }
    
    query = query.order('ingredients.name')
    
    const { data: stockLevels, error } = await query
    
    if (error) {
      console.error('Error fetching stock levels:', error)
      return NextResponse.json({ error: 'Failed to fetch stock levels' }, { status: 500 })
    }
    
    return NextResponse.json({ stockLevels: stockLevels || [] })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

// Create or update stock level
export async function POST(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const validatedData = stockLevelSchema.parse(body)
    
    const supabase = getServiceClient()
    
    // Check if stock level already exists
    const { data: existing } = await supabase
      .from('stock_levels')
      .select('id')
      .eq('branch_id', validatedData.branch_id)
      .eq('ingredient_id', validatedData.ingredient_id)
      .maybeSingle()
    
    let result
    if (existing) {
      // Update existing
      const { data, error } = await supabase
        .from('stock_levels')
        .update({
          current_quantity: validatedData.current_quantity,
          par_level: validatedData.par_level,
          reorder_point: validatedData.reorder_point,
          last_updated: new Date().toISOString(),
        })
        .eq('id', existing.id)
        .select(`
          *,
          branches (id, name),
          ingredients (*)
        `)
        .single()
      
      result = { data, error }
    } else {
      // Create new
      const { data, error } = await supabase
        .from('stock_levels')
        .insert({
          branch_id: validatedData.branch_id,
          ingredient_id: validatedData.ingredient_id,
          current_quantity: validatedData.current_quantity,
          par_level: validatedData.par_level,
          reorder_point: validatedData.reorder_point,
        })
        .select(`
          *,
          branches (id, name),
          ingredients (*)
        `)
        .single()
      
      result = { data, error }
    }
    
    if (result.error) {
      console.error('Error creating/updating stock level:', result.error)
      return NextResponse.json({ error: 'Failed to create/update stock level' }, { status: 500 })
    }
    
    return NextResponse.json({ stockLevel: result.data }, { status: existing ? 200 : 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error creating/updating stock level:', error)
    return NextResponse.json({ error: 'Failed to create/update stock level' }, { status: 500 })
  }
}

const updateStockLevelSchema = stockLevelSchema.extend({
  id: z.string().uuid(),
})

// Update stock level
export async function PATCH(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const validatedData = updateStockLevelSchema.parse(body)
    const { id, ...updateData } = validatedData
    
    const supabase = getServiceClient()
    
    const { data: stockLevel, error } = await supabase
      .from('stock_levels')
      .update({
        current_quantity: updateData.current_quantity,
        par_level: updateData.par_level,
        reorder_point: updateData.reorder_point,
        last_updated: new Date().toISOString(),
      })
      .eq('id', id)
      .select(`
        *,
        branches (id, name),
        ingredients (*)
      `)
      .single()
    
    if (error) {
      console.error('Error updating stock level:', error)
      return NextResponse.json({ error: 'Failed to update stock level' }, { status: 500 })
    }
    
    return NextResponse.json({ stockLevel })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error updating stock level:', error)
    return NextResponse.json({ error: 'Failed to update stock level' }, { status: 500 })
  }
}

