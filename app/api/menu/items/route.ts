import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'
import { getMenuItems, createMenuItem, updateMenuItem, deleteMenuItem as deleteMenuItemFunc } from '@/lib/api/menu'
import { z } from 'zod'

export async function GET() {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const items = await getMenuItems(org.id)
    
    return NextResponse.json({ items })
  } catch (error) {
    console.error('Error fetching menu items:', error)
    return NextResponse.json({ error: 'Failed to fetch menu items' }, { status: 500 })
  }
}

const menuItemSchema = z.object({
  name_en: z.string().min(1),
  name_ar: z.string().optional(),
  description_en: z.string().optional(),
  description_ar: z.string().optional(),
  price: z.number().positive(),
  cost_price: z.number().positive().optional(),
  category_id: z.string().uuid(),
  image_url: z.string().url().optional().or(z.literal('')),
  is_vegetarian: z.boolean().optional(),
  is_vegan: z.boolean().optional(),
  is_gluten_free: z.boolean().optional(),
})

export async function POST(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const validatedData = menuItemSchema.parse(body)
    
    const item = await createMenuItem(org.id, validatedData)
    
    return NextResponse.json({ item }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error creating menu item:', error)
    return NextResponse.json({ error: 'Failed to create menu item' }, { status: 500 })
  }
}

const updateMenuItemSchema = menuItemSchema.extend({
  id: z.string().uuid(),
}).partial()

export async function PATCH(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const validatedData = updateMenuItemSchema.parse(body)
    
    const { id, ...updateData } = validatedData
    const item = await updateMenuItem(org.id, id!, updateData)
    
    return NextResponse.json({ item })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error updating menu item:', error)
    return NextResponse.json({ error: 'Failed to update menu item' }, { status: 500 })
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
    
    await deleteMenuItemFunc(org.id, id)
    
    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error deleting menu item:', error)
    return NextResponse.json({ error: 'Failed to delete menu item' }, { status: 500 })
  }
}

