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

export async function GET(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const { searchParams } = new URL(request.url)
    const limit = searchParams.get('limit')
    const visibility = searchParams.get('visibility')
    const rating = searchParams.get('rating')
    const sentiment = searchParams.get('sentiment')
    const featured = searchParams.get('featured')
    const dateFrom = searchParams.get('date_from')
    const dateTo = searchParams.get('date_to')
    
    const supabase = getServiceClient()
    
    let query = supabase
      .from('feedback')
      .select(`
        *,
        customers (
          id,
          name,
          phone,
          email
        ),
        orders (
          order_number
        )
      `)
      .eq('organization_id', org.id)
      .order('created_at', { ascending: false })
    
    if (visibility) {
      query = query.eq('visibility', visibility)
    }
    
    if (rating) {
      query = query.eq('rating', parseInt(rating))
    }
    
    if (sentiment) {
      query = query.eq('sentiment', sentiment)
    }
    
    if (featured === 'true') {
      query = query.eq('is_featured', true)
    }
    
    if (dateFrom) {
      query = query.gte('created_at', dateFrom)
    }
    
    if (dateTo) {
      query = query.lte('created_at', dateTo)
    }
    
    if (limit) {
      query = query.limit(parseInt(limit))
    }
    
    const { data: feedback, error } = await query
    
    if (error) {
      console.error('Error fetching feedback:', error)
      return NextResponse.json({ error: 'Failed to fetch feedback' }, { status: 500 })
    }
    
    return NextResponse.json({ feedback: feedback || [] })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

const feedbackSchema = z.object({
  order_id: z.string().uuid().optional(),
  customer_id: z.string().uuid().optional(),
  rating: z.number().min(1).max(5),
  comment: z.string().optional(),
  visibility: z.enum(['public', 'private']).optional(),
  category_tags: z.array(z.string()).optional(),
})

export async function POST(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const validatedData = feedbackSchema.parse(body)
    
    const supabase = getServiceClient()
    
    // If order_id provided, verify it belongs to organization
    if (validatedData.order_id) {
      const { data: order } = await supabase
        .from('orders')
        .select('id, organization_id, customer_id')
        .eq('id', validatedData.order_id)
        .eq('organization_id', org.id)
        .single()
      
      if (!order) {
        return NextResponse.json({ error: 'Order not found' }, { status: 404 })
      }
      
      // Use order's customer_id if not provided
      if (!validatedData.customer_id && order.customer_id) {
        validatedData.customer_id = order.customer_id
      }
    }
    
    // Create feedback
    const { data: feedback, error } = await supabase
      .from('feedback')
      .insert({
        organization_id: org.id,
        order_id: validatedData.order_id || null,
        customer_id: validatedData.customer_id || null,
        rating: validatedData.rating,
        comment: validatedData.comment || null,
        visibility: validatedData.visibility || 'public',
        category_tags: validatedData.category_tags || null,
      })
      .select()
      .single()
    
    if (error) {
      console.error('Error creating feedback:', error)
      return NextResponse.json({ error: 'Failed to create feedback' }, { status: 500 })
    }
    
    // Trigger AI sentiment analysis asynchronously (don't wait)
    fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/feedback/${feedback.id}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }).catch(err => console.error('Error triggering sentiment analysis:', err))
    
    // Award loyalty points for feedback (optional)
    if (validatedData.customer_id) {
      // Award 10 points for leaving feedback
      const { data: loyaltyCard } = await supabase
        .from('loyalty_cards')
        .select('id, points_balance')
        .eq('organization_id', org.id)
        .eq('customer_id', validatedData.customer_id)
        .single()
      
      if (loyaltyCard) {
        await supabase
          .from('loyalty_cards')
          .update({ points_balance: (loyaltyCard.points_balance || 0) + 10 })
          .eq('id', loyaltyCard.id)
        
        // Create transaction record
        await supabase
          .from('loyalty_transactions')
          .insert({
            loyalty_card_id: loyaltyCard.id,
            transaction_type: 'earned',
            points: 10,
            description: 'Feedback reward',
          })
      }
    }
    
    return NextResponse.json({ feedback }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

