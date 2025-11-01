import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'
import { getLoyaltyCard } from '@/lib/api/loyalty'
import { createClient as createServiceClient } from '@supabase/supabase-js'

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

export async function POST(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const { phone, email } = body
    
    if (!phone && !email) {
      return NextResponse.json({ error: 'Phone or email required' }, { status: 400 })
    }
    
    const supabase = getServiceClient()
    
    // Find customer by phone or email
    let query = supabase
      .from('customers')
      .select('id')
      .eq('organization_id', org.id)
      .limit(1)
    
    if (phone) {
      query = query.eq('phone', phone)
    } else if (email) {
      query = query.eq('email', email)
    }
    
    const { data: customers, error: customerError } = await query
    
    if (customerError || !customers || customers.length === 0) {
      return NextResponse.json({ points: 0, hasCard: false })
    }
    
    const customerId = customers[0].id
    
    // Get loyalty card
    const card = await getLoyaltyCard(org.id, customerId)
    
    if (!card) {
      return NextResponse.json({ points: 0, hasCard: false })
    }
    
    return NextResponse.json({
      points: card.points_balance,
      hasCard: true,
      cardId: card.id,
    })
  } catch (error) {
    console.error('Error checking loyalty balance:', error)
    return NextResponse.json({ error: 'Failed to check balance' }, { status: 500 })
  }
}

