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

const ingredientSchema = z.object({
  name: z.string().min(1),
  unit: z.string().min(1), // e.g., "kg", "grams", "liters", "pieces"
  category: z.string().optional(),
  supplier: z.string().optional(),
})

export async function GET() {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const supabase = getServiceClient()
    
    const { data: ingredients, error } = await supabase
      .from('ingredients')
      .select('*')
      .eq('organization_id', org.id)
      .order('name')
    
    if (error) {
      console.error('Error fetching ingredients:', error)
      return NextResponse.json({ error: 'Failed to fetch ingredients' }, { status: 500 })
    }
    
    return NextResponse.json({ ingredients: ingredients || [] })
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
    const validatedData = ingredientSchema.parse(body)
    
    const supabase = getServiceClient()
    
    const { data: ingredient, error } = await supabase
      .from('ingredients')
      .insert({
        organization_id: org.id,
        name: validatedData.name,
        unit: validatedData.unit,
        category: validatedData.category || null,
        supplier: validatedData.supplier || null,
      })
      .select()
      .single()
    
    if (error) {
      console.error('Error creating ingredient:', error)
      return NextResponse.json({ error: 'Failed to create ingredient' }, { status: 500 })
    }
    
    return NextResponse.json({ ingredient }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error creating ingredient:', error)
    return NextResponse.json({ error: 'Failed to create ingredient' }, { status: 500 })
  }
}

const updateIngredientSchema = ingredientSchema.extend({
  id: z.string().uuid(),
})

export async function PATCH(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const validatedData = updateIngredientSchema.parse(body)
    const { id, ...updateData } = validatedData
    
    const supabase = getServiceClient()
    
    const { data: ingredient, error } = await supabase
      .from('ingredients')
      .update({
        name: updateData.name,
        unit: updateData.unit,
        category: updateData.category || null,
        supplier: updateData.supplier || null,
      })
      .eq('id', id)
      .eq('organization_id', org.id)
      .select()
      .single()
    
    if (error) {
      console.error('Error updating ingredient:', error)
      return NextResponse.json({ error: 'Failed to update ingredient' }, { status: 500 })
    }
    
    return NextResponse.json({ ingredient })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error updating ingredient:', error)
    return NextResponse.json({ error: 'Failed to update ingredient' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const { id } = z.object({ id: z.string().uuid() }).parse(body)
    
    const supabase = getServiceClient()
    
    const { error } = await supabase
      .from('ingredients')
      .delete()
      .eq('id', id)
      .eq('organization_id', org.id)
    
    if (error) {
      console.error('Error deleting ingredient:', error)
      return NextResponse.json({ error: 'Failed to delete ingredient' }, { status: 500 })
    }
    
    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error deleting ingredient:', error)
    return NextResponse.json({ error: 'Failed to delete ingredient' }, { status: 500 })
  }
}

