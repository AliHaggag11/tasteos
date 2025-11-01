import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'
import { getCategories, createCategory, updateCategory, deleteCategory as deleteCategoryFunc } from '@/lib/api/menu'
import { z } from 'zod'

export async function GET() {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const categories = await getCategories(org.id)
    
    return NextResponse.json({ categories })
  } catch (error) {
    console.error('Error fetching categories:', error)
    return NextResponse.json({ error: 'Failed to fetch categories' }, { status: 500 })
  }
}

const categorySchema = z.object({
  name_en: z.string().min(1),
  name_ar: z.string().optional(),
  description: z.string().optional(),
  display_order: z.number().optional(),
})

export async function POST(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const validatedData = categorySchema.parse(body)
    
    const category = await createCategory(org.id, validatedData)
    
    return NextResponse.json({ category }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error creating category:', error)
    return NextResponse.json({ error: 'Failed to create category' }, { status: 500 })
  }
}

const updateCategorySchema = categorySchema.extend({
  id: z.string().uuid(),
})

export async function PATCH(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const validatedData = updateCategorySchema.parse(body)
    
    const { id, ...updateData } = validatedData
    const category = await updateCategory(org.id, id, updateData)
    
    return NextResponse.json({ category })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error updating category:', error)
    return NextResponse.json({ error: 'Failed to update category' }, { status: 500 })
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
    
    await deleteCategoryFunc(org.id, id)
    
    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error deleting category:', error)
    return NextResponse.json({ error: 'Failed to delete category' }, { status: 500 })
  }
}
