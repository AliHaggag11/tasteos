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

export async function GET() {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const supabase = getServiceClient()
    
    // Get all passes for loyalty cards in this organization
    const { data: loyaltyCards } = await supabase
      .from('loyalty_cards')
      .select('id')
      .eq('organization_id', org.id)
    
    if (!loyaltyCards || loyaltyCards.length === 0) {
      return NextResponse.json({ passes: [] })
    }
    
    const loyaltyCardIds = loyaltyCards.map(card => card.id)
    
    const { data: passes, error } = await supabase
      .from('apple_wallet_passes')
      .select(`
        *,
        loyalty_cards (
          points_balance,
          tier,
          customers (
            name,
            phone
          )
        )
      `)
      .in('loyalty_card_id', loyaltyCardIds)
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('Error fetching passes:', error)
      return NextResponse.json({ error: 'Failed to fetch passes' }, { status: 500 })
    }
    
    return NextResponse.json({ passes: passes || [] })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

