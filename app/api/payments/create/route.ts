import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'
import { getPaymentCredentials } from '@/lib/api/payment-credentials'
import { paymobService } from '@/lib/payments/paymob'
import { z } from 'zod'

const paymentRequestSchema = z.object({
  amount: z.number().positive(),
  currency: z.string().default('EGP'),
  orderId: z.string().uuid(),
  billingData: z.object({
    apartment: z.string(),
    email: z.string().email(),
    floor: z.string(),
    first_name: z.string(),
    street: z.string(),
    building: z.string(),
    phone_number: z.string(),
    shipping_method: z.string().default('NA'),
    postal_code: z.string(),
    city: z.string(),
    country: z.string().default('EG'),
    last_name: z.string(),
    state: z.string(),
  }),
})

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { orderId } = body
    
    // Get organization from order (for public access)
    let org
    if (orderId) {
      const { getOrderById } = await import('@/lib/api/orders')
      const order = await getOrderById(orderId)
      if (order) {
        // Get organization ID from order
        org = { id: order.organization_id }
      }
    }
    
    // Fallback to getting org from context (for dashboard access)
    if (!org) {
      org = await getOrganization()
    }
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    // Get encrypted credentials
    const credentials = await getPaymentCredentials(org.id)
    
    if (!credentials) {
      return NextResponse.json({ 
        error: 'Payment credentials not configured. Please set up Paymob in settings.' 
      }, { status: 400 })
    }
    
    const validatedData = paymentRequestSchema.parse(body)
    
    // Generate payment key
    const { paymentKey, iframeUrl } = await paymobService.generatePaymentKey(
      credentials,
      validatedData
    )
    
    return NextResponse.json({ paymentKey, iframeUrl })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error creating payment:', error)
    return NextResponse.json({ error: 'Failed to create payment' }, { status: 500 })
  }
}

