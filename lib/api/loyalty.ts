import { createClient } from '@/lib/supabase/server'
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

export async function getLoyaltyCard(organizationId: string, customerId: string) {
  const supabase = getServiceClient()
  
  const { data, error } = await supabase
    .from('loyalty_cards')
    .select('*')
    .eq('organization_id', organizationId)
    .eq('customer_id', customerId)
    .single()
  
  if (error && error.code === 'PGRST116') {
    // Card doesn't exist yet
    return null
  }
  
  if (error) throw error
  return data
}

export async function createLoyaltyCard(organizationId: string, customerId: string) {
  const supabase = getServiceClient()
  
  const { data, error } = await supabase
    .from('loyalty_cards')
    .insert({
      organization_id: organizationId,
      customer_id: customerId,
      points_balance: 0,
      tier: 'Silver',
      is_active: true,
    })
    .select()
    .single()
  
  if (error) throw error
  return data
}

export async function addPoints(
  loyaltyCardId: string,
  points: number,
  reason: string,
  orderId?: string
) {
  const supabase = getServiceClient()
  
  // Get current balance
  const { data: card } = await supabase
    .from('loyalty_cards')
    .select('points_balance')
    .eq('id', loyaltyCardId)
    .single()
  
  if (!card) throw new Error('Loyalty card not found')
  
  const newBalance = card.points_balance + points
  
  // Update card
  const { data: updatedCard, error: updateError } = await supabase
    .from('loyalty_cards')
    .update({ points_balance: newBalance })
    .eq('id', loyaltyCardId)
    .select()
    .single()
  
  if (updateError) throw updateError
  
  // Add transaction record
  await supabase
    .from('loyalty_transactions')
    .insert({
      loyalty_card_id: loyaltyCardId,
      points_change: points,
      balance_after: newBalance,
      transaction_type: 'earned',
      description: reason,
      order_id: orderId,
    })
  
  return updatedCard
}

export async function redeemPoints(
  loyaltyCardId: string,
  points: number,
  description: string
) {
  const supabase = getServiceClient()
  
  const { data: card } = await supabase
    .from('loyalty_cards')
    .select('points_balance')
    .eq('id', loyaltyCardId)
    .single()
  
  if (!card) throw new Error('Loyalty card not found')
  if (card.points_balance < points) throw new Error('Insufficient points')
  
  const newBalance = card.points_balance - points
  
  const { data: updatedCard, error } = await supabase
    .from('loyalty_cards')
    .update({ points_balance: newBalance })
    .eq('id', loyaltyCardId)
    .select()
    .single()
  
  if (error) throw error
  
  await supabase
    .from('loyalty_transactions')
    .insert({
      loyalty_card_id: loyaltyCardId,
      points_change: -points,
      balance_after: newBalance,
      transaction_type: 'redeemed',
      description,
    })
  
  return updatedCard
}

export async function getLoyaltyTransactions(cardId: string) {
  const supabase = getServiceClient()
  
  const { data, error } = await supabase
    .from('loyalty_transactions')
    .select('*')
    .eq('loyalty_card_id', cardId)
    .order('created_at', { ascending: false })
    .limit(50)
  
  if (error) throw error
  return data
}

