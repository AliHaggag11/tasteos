import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'
import { createAppleWalletPass } from '@/lib/apple-wallet/pass-generator'
import { getLoyaltyCard } from '@/lib/api/loyalty'
import { z } from 'zod'

const createPassSchema = z.object({
  loyalty_card_id: z.string().uuid(),
})

export async function POST(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const { loyalty_card_id } = createPassSchema.parse(body)
    
    // Get loyalty card details
    const loyaltyCard = await getLoyaltyCard(org.id, loyalty_card_id)
    
    if (!loyaltyCard) {
      return NextResponse.json({ error: 'Loyalty card not found' }, { status: 404 })
    }
    
    // Get customer details
    const { createClient as createServiceClient } = await import('@supabase/supabase-js')
    const supabase = createServiceClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    )
    
    const { data: customer } = await supabase
      .from('customers')
      .select('name, phone')
      .eq('id', loyaltyCard.customer_id)
      .single()
    
    // Generate pass
    const pass = await createAppleWalletPass({
      organizationId: org.id,
      loyaltyCardId: loyalty_card_id,
      pointsBalance: loyaltyCard.points_balance,
      tier: loyaltyCard.tier,
      customerName: customer?.name || undefined,
      customerPhone: customer?.phone || undefined,
    })
    
    return NextResponse.json({
      passUrl: pass.passUrl,
      serialNumber: pass.serialNumber,
      message: 'Pass generated. Note: Actual .pkpass file requires Apple certificates for production.',
    }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error generating Apple Wallet pass:', error)
    return NextResponse.json({ 
      error: 'Failed to generate pass',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

