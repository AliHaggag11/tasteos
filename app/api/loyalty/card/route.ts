import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'
import { getLoyaltyCard, createLoyaltyCard } from '@/lib/api/loyalty'
import { z } from 'zod'

export async function GET(request: Request) {
  try {
    const org = await getOrganization()
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const { searchParams } = new URL(request.url)
    const customerId = searchParams.get('customer_id')
    
    if (!customerId) {
      return NextResponse.json({ error: 'customer_id required' }, { status: 400 })
    }
    
    let card = await getLoyaltyCard(org.id, customerId)
    
    if (!card) {
      card = await createLoyaltyCard(org.id, customerId)
    }
    
    return NextResponse.json({ card })
  } catch (error) {
    console.error('Error fetching loyalty card:', error)
    return NextResponse.json({ error: 'Failed to fetch loyalty card' }, { status: 500 })
  }
}

