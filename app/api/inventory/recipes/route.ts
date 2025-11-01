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

const recipeItemSchema = z.object({
  menu_item_id: z.string().uuid(),
  ingredient_id: z.string().uuid(),
  quantity: z.number().positive(),
})

// GET recipes for a menu item
export async function GET(request: Request) {
  try {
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
    
    const { data: recipes, error } = await supabase
      .from('item_ingredients')
      .select(`
        *,
        ingredients (
          id,
          name,
          unit,
          category
        )
      `)
      .eq('menu_item_id', menuItemId)
    
    if (error) {
      console.error('Error fetching recipes:', error)
      return NextResponse.json({ error: 'Failed to fetch recipes' }, { status: 500 })
    }
    
    return NextResponse.json({ recipes: recipes || [] })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

// Add ingredient to a menu item recipe
export async function POST(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const validatedData = recipeItemSchema.parse(body)
    
    const supabase = getServiceClient()
    
    const { data: recipe, error } = await supabase
      .from('item_ingredients')
      .insert({
        menu_item_id: validatedData.menu_item_id,
        ingredient_id: validatedData.ingredient_id,
        quantity: validatedData.quantity,
      })
      .select(`
        *,
        ingredients (
          id,
          name,
          unit,
          category
        )
      `)
      .single()
    
    if (error) {
      console.error('Error creating recipe item:', error)
      return NextResponse.json({ error: 'Failed to create recipe item' }, { status: 500 })
    }
    
    return NextResponse.json({ recipe }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error creating recipe item:', error)
    return NextResponse.json({ error: 'Failed to create recipe item' }, { status: 500 })
  }
}

const updateRecipeItemSchema = recipeItemSchema.extend({
  id: z.string().uuid(),
})

// Update recipe item quantity
export async function PATCH(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const validatedData = updateRecipeItemSchema.parse(body)
    const { id, ...updateData } = validatedData
    
    const supabase = getServiceClient()
    
    const { data: recipe, error } = await supabase
      .from('item_ingredients')
      .update({
        quantity: updateData.quantity,
      })
      .eq('id', id)
      .select(`
        *,
        ingredients (
          id,
          name,
          unit,
          category
        )
      `)
      .single()
    
    if (error) {
      console.error('Error updating recipe item:', error)
      return NextResponse.json({ error: 'Failed to update recipe item' }, { status: 500 })
    }
    
    return NextResponse.json({ recipe })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error updating recipe item:', error)
    return NextResponse.json({ error: 'Failed to update recipe item' }, { status: 500 })
  }
}

// Delete recipe item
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
      .from('item_ingredients')
      .delete()
      .eq('id', id)
    
    if (error) {
      console.error('Error deleting recipe item:', error)
      return NextResponse.json({ error: 'Failed to delete recipe item' }, { status: 500 })
    }
    
    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error deleting recipe item:', error)
    return NextResponse.json({ error: 'Failed to delete recipe item' }, { status: 500 })
  }
}

