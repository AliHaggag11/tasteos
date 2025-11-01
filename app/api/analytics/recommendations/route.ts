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

const trackRecommendationSchema = z.object({
  recommended_item: z.string(),
  recommendation_type: z.enum(['upsell', 'personalized', 'popular']),
  clicked: z.boolean(),
  added_to_cart: z.boolean().optional(),
})

export async function POST(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      // For public routes, try to get org from menu item
      const body = await request.json()
      const { recommended_item } = body
      
      // Try to find organization from menu item
      const supabase = getServiceClient()
      const { data: menuItem } = await supabase
        .from('menu_items')
        .select('organization_id')
        .eq('name_en', recommended_item)
        .maybeSingle()
      
      if (!menuItem) {
        return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
      }
      
      // Track without org context (we have org_id from menu item)
      const validatedData = trackRecommendationSchema.parse(body)
      
      // For now, just log it (you could create a recommendations_tracking table)
      console.log('Recommendation tracked:', {
        organization_id: menuItem.organization_id,
        ...validatedData,
      })
      
      return NextResponse.json({ success: true })
    }
    
    const body = await request.json()
    const validatedData = trackRecommendationSchema.parse(body)
    
    // Log recommendation tracking (you could store this in a recommendations_tracking table)
    console.log('Recommendation tracked:', {
      organization_id: org.id,
      ...validatedData,
    })
    
    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error tracking recommendation:', error)
    return NextResponse.json({ error: 'Failed to track recommendation' }, { status: 500 })
  }
}

