import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'
import { getLoyaltyTransactions } from '@/lib/api/loyalty'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const cardId = searchParams.get('card_id')
    
    if (!cardId) {
      return NextResponse.json({ error: 'Card ID required' }, { status: 400 })
    }
    
    const transactions = await getLoyaltyTransactions(cardId)
    
    return NextResponse.json({ transactions })
  } catch (error) {
    console.error('Error fetching transactions:', error)
    return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 })
  }
}

