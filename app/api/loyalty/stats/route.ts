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
    
    const supabase = getServiceClient()
    
    // Calculate date range for this month
    const now = new Date()
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    
    // Count active members
    const { count: activeMembers } = await supabase
      .from('loyalty_cards')
      .select('*', { count: 'exact', head: true })
      .eq('organization_id', org.id)
      .eq('is_active', true)
    
    // Count points redeemed this month
    const { data: monthlyRedemptions, error: redemptionError } = await supabase
      .from('loyalty_transactions')
      .select('points_change')
      .eq('transaction_type', 'redeemed')
      .gte('created_at', firstDayOfMonth.toISOString())
    
    if (redemptionError) {
      console.error('Error fetching redemptions:', redemptionError)
      return NextResponse.json({ error: 'Failed to fetch redemptions' }, { status: 500 })
    }
    
    // Calculate total points redeemed this month
    const pointsRedeemed = monthlyRedemptions?.reduce((sum, txn) => 
      sum + Math.abs(txn.points_change || 0), 0
    ) || 0
    
    // Calculate redemption rate (percentage of members who redeemed)
    const { data: allMembers } = await supabase
      .from('loyalty_cards')
      .select('id')
      .eq('organization_id', org.id)
      .eq('is_active', true)
    
    const { data: monthlyEarnings } = await supabase
      .from('loyalty_transactions')
      .select('loyalty_card_id')
      .eq('transaction_type', 'earned')
      .gte('created_at', firstDayOfMonth.toISOString())
    
    const totalMembers = allMembers?.length || 0
    const membersWhoEarned = new Set(monthlyEarnings?.map(t => t.loyalty_card_id)).size
    const redemptionRate = totalMembers > 0 ? Math.round((membersWhoEarned / totalMembers) * 100) : 0
    
    return NextResponse.json({
      stats: {
        activeMembers: activeMembers || 0,
        pointsRedeemed,
        redemptionRate,
      }
    })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

