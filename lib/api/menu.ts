import { createClient } from '@/lib/supabase/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { z } from 'zod'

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

const menuItemSchema = z.object({
  name_en: z.string().min(1),
  name_ar: z.string().optional(),
  description_en: z.string().optional(),
  description_ar: z.string().optional(),
  price: z.number().positive(),
  cost_price: z.number().positive().optional(),
  category_id: z.string().uuid(),
  image_url: z.string().url().optional(),
  is_vegetarian: z.boolean().optional(),
  is_vegan: z.boolean().optional(),
  is_gluten_free: z.boolean().optional(),
})

export async function getMenuItems(organizationId: string) {
  // Use service role client to bypass RLS for consistency
  const supabase = getServiceClient()
  
  const { data, error } = await supabase
    .from('menu_items')
    .select(`
      *,
      categories (
        id,
        name_en,
        name_ar
      )
    `)
    .eq('organization_id', organizationId)
    .eq('is_available', true)
    .order('display_order')
  
  if (error) throw error
  return data
}

export async function getCategories(organizationId: string) {
  // Use service role client to bypass RLS for consistency
  const supabase = getServiceClient()
  
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('organization_id', organizationId)
    .eq('is_active', true)
    .order('display_order')
  
  if (error) throw error
  return data
}

export async function createCategory(
  organizationId: string,
  data: { name_en: string; name_ar?: string; description?: string; display_order?: number }
) {
  // Use service role client to bypass RLS (permissions checked in API route)
  const supabase = getServiceClient()
  
  const { data: category, error } = await supabase
    .from('categories')
    .insert({
      organization_id: organizationId,
      name_en: data.name_en,
      name_ar: data.name_ar,
      description: data.description,
      display_order: data.display_order ?? 0,
      is_active: true,
    })
    .select()
    .single()
  
  if (error) throw error
  return category
}

export async function updateCategory(
  organizationId: string,
  id: string,
  data: { name_en?: string; name_ar?: string; description?: string; display_order?: number }
) {
  // Use service role client to bypass RLS (permissions checked in API route)
  const supabase = getServiceClient()
  
  const updateData: any = {}
  if (data.name_en !== undefined) updateData.name_en = data.name_en
  if (data.name_ar !== undefined) updateData.name_ar = data.name_ar
  if (data.description !== undefined) updateData.description = data.description
  if (data.display_order !== undefined) updateData.display_order = data.display_order
  
  const { data: category, error } = await supabase
    .from('categories')
    .update(updateData)
    .eq('id', id)
    .eq('organization_id', organizationId)
    .select()
    .single()
  
  if (error) throw error
  return category
}

export async function deleteCategory(organizationId: string, id: string) {
  // Use service role client to bypass RLS (permissions checked in API route)
  const supabase = getServiceClient()
  
  const { error } = await supabase
    .from('categories')
    .update({ is_active: false })
    .eq('id', id)
    .eq('organization_id', organizationId)
  
  if (error) throw error
}

export async function createMenuItem(organizationId: string, data: z.infer<typeof menuItemSchema>) {
  // Use service role client to bypass RLS (permissions checked in API route)
  const supabase = getServiceClient()
  
  const { data: item, error } = await supabase
    .from('menu_items')
    .insert({
      organization_id: organizationId,
      ...data,
    })
    .select()
    .single()
  
  if (error) throw error
  return item
}

export async function updateMenuItem(
  organizationId: string,
  id: string,
  data: Partial<z.infer<typeof menuItemSchema>>
) {
  // Use service role client to bypass RLS (permissions checked in API route)
  const supabase = getServiceClient()
  
  const updateData: any = {}
  if (data.name_en !== undefined) updateData.name_en = data.name_en
  if (data.name_ar !== undefined) updateData.name_ar = data.name_ar
  if (data.description_en !== undefined) updateData.description_en = data.description_en
  if (data.description_ar !== undefined) updateData.description_ar = data.description_ar
  if (data.price !== undefined) updateData.price = data.price
  if (data.cost_price !== undefined) updateData.cost_price = data.cost_price
  if (data.category_id !== undefined) updateData.category_id = data.category_id
  if (data.image_url !== undefined) updateData.image_url = data.image_url
  if (data.is_vegetarian !== undefined) updateData.is_vegetarian = data.is_vegetarian
  if (data.is_vegan !== undefined) updateData.is_vegan = data.is_vegan
  if (data.is_gluten_free !== undefined) updateData.is_gluten_free = data.is_gluten_free
  
  const { data: item, error } = await supabase
    .from('menu_items')
    .update(updateData)
    .eq('id', id)
    .eq('organization_id', organizationId)
    .select()
    .single()
  
  if (error) throw error
  return item
}

export async function deleteMenuItem(organizationId: string, id: string) {
  // Use service role client to bypass RLS (permissions checked in API route)
  const supabase = getServiceClient()
  
  const { error } = await supabase
    .from('menu_items')
    .update({ is_available: false })
    .eq('id', id)
    .eq('organization_id', organizationId)
  
  if (error) throw error
}

