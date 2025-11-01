import { NextResponse } from 'next/server'
import { getPaymentCredentials } from '@/lib/api/payment-credentials'
import { paymobService } from '@/lib/payments/paymob'
import { createClient } from '@/lib/supabase/server'
import { headers } from 'next/headers'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const requestHeaders = await headers()
    
    // Extract organization ID from query params (you'll need to pass this when setting up webhook)
    const url = new URL(request.url)
    const orgId = url.searchParams.get('org_id')
    
    if (!orgId) {
      return NextResponse.json({ error: 'Organization ID required' }, { status: 400 })
    }
    
    // Get credentials
    const credentials = await getPaymentCredentials(orgId)
    
    if (!credentials) {
      return NextResponse.json({ error: 'Credentials not found' }, { status: 404 })
    }
    
    // Verify HMAC signature
    const signature = requestHeaders.get('x-paymob-signature')
    
    if (signature && !paymobService.verifyWebhook(credentials, body, signature)) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
    }
    
    // Process webhook
    const { obj } = body
    
    if (obj.success) {
      // Update payment status
      const supabase = await createClient()
      
      await supabase
        .from('payments')
        .update({
          status: 'success',
          paymob_response: body,
        })
        .eq('order_id', obj.order.id)
      
      // Update order status
      await supabase
        .from('orders')
        .update({ status: 'confirmed' })
        .eq('id', obj.order.merchant_order_id)
      
      return NextResponse.json({ success: true })
    }
    
    return NextResponse.json({ success: false })
  } catch (error) {
    console.error('Webhook error:', error)
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 })
  }
}

