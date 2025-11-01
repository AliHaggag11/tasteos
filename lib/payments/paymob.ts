import { decrypt, encrypt } from '@/lib/encryption'

interface PaymobCredentials {
  api_key: string
  secret_key: string
  hmac_key: string
  public_key: string
  integration_ids: {
    card?: number
    wallet?: number
  }
}

interface PaymentRequest {
  amount: number
  currency: string
  orderId: string
  billingData: {
    apartment: string
    email: string
    floor: string
    first_name: string
    street: string
    building: string
    phone_number: string
    shipping_method: string
    postal_code: string
    city: string
    country: string
    last_name: string
    state: string
  }
}

/**
 * Paymob API Integration for Egypt
 * Reference: https://developers.paymob.com/hub/egypt
 */

class PaymobService {
  private async authenticate(apiKey: string): Promise<string> {
    const response = await fetch('https://accept.paymob.com/api/auth/tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: apiKey }),
    })

    if (!response.ok) {
      throw new Error('Failed to authenticate with Paymob')
    }

    const data = await response.json()
    return data.token
  }

  private async registerOrder(
    token: string,
    amount: number,
    currency: string,
    orderId: string
  ): Promise<number> {
    const response = await fetch('https://accept.paymob.com/api/ecommerce/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auth_token: token,
        delivery_needed: 'false',
        amount_cents: amount * 100, // Convert to cents
        currency,
        items: [
          {
            name: `Order ${orderId}`,
            amount_cents: amount * 100,
            description: `Order ${orderId}`,
            quantity: '1',
          },
        ],
      }),
    })

    if (!response.ok) {
      throw new Error('Failed to register order with Paymob')
    }

    const data = await response.json()
    return data.id
  }

  async generatePaymentKey(
    credentials: PaymobCredentials,
    request: PaymentRequest
  ): Promise<{ paymentKey: string; iframeUrl: string }> {
    try {
      // Step 1: Authenticate
      const token = await this.authenticate(credentials.api_key)

      // Step 2: Register order
      const paymobOrderId = await this.registerOrder(
        token,
        request.amount,
        request.currency,
        request.orderId
      )

      // Step 3: Generate payment key
      const response = await fetch('https://accept.paymob.com/api/acceptance/payment_keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          auth_token: token,
          amount_cents: request.amount * 100,
          expiration: 3600,
          order_id: paymobOrderId,
          billing_data: request.billingData,
          currency: request.currency,
          integration_id: credentials.integration_ids.card,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to generate payment key')
      }

      const data = await response.json()
      const paymentKey = data.token

      // Construct iframe URL
      const iframeUrl = `https://accept.paymob.com/api/acceptance/iframes/${credentials.public_key}?payment_token=${paymentKey}`

      return { paymentKey, iframeUrl }
    } catch (error) {
      console.error('Paymob error:', error)
      throw error
    }
  }

  verifyWebhook(
    credentials: PaymobCredentials,
    payload: any,
    signature: string
  ): boolean {
    // Verify HMAC signature
    const crypto = require('crypto')
    const hmac = crypto.createHmac('sha512', credentials.hmac_key)
    hmac.update(JSON.stringify(payload))
    const calculatedSignature = hmac.digest('hex')

    return calculatedSignature === signature
  }
}

export const paymobService = new PaymobService()

