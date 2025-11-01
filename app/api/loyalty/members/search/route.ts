import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'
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

export async function GET(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q')
    
    if (!query || query.trim().length < 2) {
      return NextResponse.json({ error: 'Query too short' }, { status: 400 })
    }
    
    const supabase = getServiceClient()
    
    // Search customers by phone or email
    const { data: customers, error: customersError } = await supabase
      .from('customers')
      .select('id')
      .or(`phone.ilike.%${query}%,email.ilike.%${query}%`)
      .limit(10)
    
    if (customersError) {
      console.error('Error searching customers:', customersError)
      return NextResponse.json({ error: 'Failed to search customers' }, { status: 500 })
    }
    
    if (!customers || customers.length === 0) {
      return NextResponse.json({ members: [] })
    }
    
    const customerIds = customers.map(c => c.id)
    
    // Get loyalty cards for these customers
    const { data: cards, error: cardsError } = await supabase
      .from('loyalty_cards')
      .select(`
        id,
        points_balance,
        tier,
        customers (
          id,
          phone,
          email,
          name
        )
      `)
      .eq('organization_id', org.id)
      .in('customer_id', customerIds)
    
    if (cardsError) {
      console.error('Error fetching loyalty cards:', cardsError)
      return NextResponse.json({ error: 'Failed to fetch loyalty cards' }, { status: 500 })
    }
    
    return NextResponse.json({ members: cards || [] })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

