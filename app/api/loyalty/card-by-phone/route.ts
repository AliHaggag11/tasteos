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
    const { searchParams } = new URL(request.url)
    const phone = searchParams.get('phone')
    
    if (!phone) {
      return NextResponse.json({ error: 'Phone number required' }, { status: 400 })
    }
    
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const supabase = getServiceClient()
    
    // Find customer by phone
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('id')
      .eq('organization_id', org.id)
      .eq('phone', phone)
      .maybeSingle()
    
    if (customerError || !customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 })
    }
    
    // Get loyalty card
    const { data: card, error: cardError } = await supabase
      .from('loyalty_cards')
      .select(`
        id,
        points_balance,
        tier,
        customers (
          name,
          phone,
          email
        )
      `)
      .eq('organization_id', org.id)
      .eq('customer_id', customer.id)
      .single()
    
    if (cardError || !card) {
      return NextResponse.json({ error: 'Loyalty card not found' }, { status: 404 })
    }
    
    return NextResponse.json({ card })
  } catch (error) {
    console.error('Error fetching loyalty card:', error)
    return NextResponse.json({ error: 'Failed to fetch loyalty card' }, { status: 500 })
  }
}

