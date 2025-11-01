'use client'

import { useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Loader2, CreditCard, AlertCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

interface Order {
  id: string
  order_number: string
  total: number
  customer_name?: string
  customer_email?: string
  customer_phone?: string
}

export default function PaymentPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const orderId = searchParams.get('orderId')
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')
  const [iframeUrl, setIframeUrl] = useState('')

  useEffect(() => {
    if (!orderId) {
      setError('Order ID is required')
      setLoading(false)
      return
    }

    fetchOrderAndInitiatePayment()
    
    // Set up realtime subscription for payment status
    const supabase = createClient()
    
    // Listen for payment status updates
    const paymentChannel = supabase
      .channel('payment-status-channel')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'payments',
          filter: `order_id=eq.${orderId}`,
        },
        (payload) => {
          const payment = payload.new as any
          
          // If payment is successful, redirect to confirmation
          if (payment.status === 'success') {
            router.push(`/order/confirm?orderId=${orderId}&payment=success`)
          } else if (payment.status === 'failed') {
            setError('Payment failed. Please try again.')
            setProcessing(false)
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${orderId}`,
        },
        (payload) => {
          const updatedOrder = payload.new as any
          // Update order status if it changes
          if (updatedOrder.status === 'confirmed') {
            // Payment was confirmed, redirect
            router.push(`/order/confirm?orderId=${orderId}&payment=success`)
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(paymentChannel)
    }
  }, [orderId, router])

  async function fetchOrderAndInitiatePayment() {
    try {
      // First get order details
      const orderRes = await fetch(`/api/orders/${orderId}`)
      const orderData = await orderRes.json()

      if (!orderRes.ok) {
        throw new Error(orderData.error || 'Failed to fetch order')
      }

      setOrder(orderData.order)

      // Then initiate payment
      await initiatePayment(orderData.order)
    } catch (err: any) {
      console.error('Error:', err)
      setError(err.message || 'Failed to load order or initiate payment')
    } finally {
      setLoading(false)
    }
  }

  async function initiatePayment(order: Order) {
    setProcessing(true)
    setError('')

    try {
      // Prepare billing data (required by Paymob)
      const nameParts = (order.customer_name || 'Customer').split(' ')
      const firstName = nameParts[0] || 'Customer'
      const lastName = nameParts.slice(1).join(' ') || 'Customer'

      const billingData = {
        apartment: 'NA',
        email: order.customer_email || 'customer@example.com',
        floor: 'NA',
        first_name: firstName,
        street: 'NA',
        building: 'NA',
        phone_number: order.customer_phone || '01111111111',
        shipping_method: 'NA',
        postal_code: '00000',
        city: 'Cairo',
        country: 'EG',
        last_name: lastName,
        state: 'Cairo',
      }

      const res = await fetch('/api/payments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Number(order.total),
          currency: 'EGP',
          orderId: order.id,
          billingData,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to initiate payment')
      }

      setIframeUrl(data.iframeUrl)

      // Listen for payment completion (Paymob redirects back with status)
      const urlParams = new URLSearchParams(window.location.search)
      const paymentStatus = urlParams.get('success')

      if (paymentStatus === 'true') {
        // Payment successful
        router.push(`/order/confirm?orderId=${orderId}&payment=success`)
      } else if (paymentStatus === 'false') {
        setError('Payment was cancelled or failed. Please try again.')
        setProcessing(false)
      }
    } catch (err: any) {
      console.error('Payment error:', err)
      setError(err.message || 'Failed to initiate payment. Please try again.')
      setProcessing(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-orange-600 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Loading payment...</p>
        </div>
      </div>
    )
  }

  if (error && !order) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-red-600 flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Payment Error
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
            <Button onClick={() => router.push('/')} className="w-full">
              Back to Menu
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!order) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 py-8">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-6">
          <CreditCard className="h-12 w-12 text-orange-600 mx-auto mb-4" />
          <h1 className="text-3xl font-bold mb-2">Complete Payment</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Order #{order.order_number} - Total: {Number(order.total).toFixed(2)} EGP
          </p>
        </div>

        {error && (
          <Card className="mb-6 border-red-200 bg-red-50 dark:bg-red-900/20">
            <CardContent className="pt-6">
              <p className="text-red-600 dark:text-red-400">{error}</p>
            </CardContent>
          </Card>
        )}

        {processing && !iframeUrl && (
          <Card>
            <CardContent className="py-12 text-center">
              <Loader2 className="h-12 w-12 animate-spin text-orange-600 mx-auto mb-4" />
              <p className="text-gray-600 dark:text-gray-400">Initiating secure payment...</p>
            </CardContent>
          </Card>
        )}

        {iframeUrl && (
          <Card>
            <CardHeader>
              <CardTitle>Secure Payment</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <p className="text-sm text-blue-800 dark:text-blue-300">
                  You will be redirected to Paymob's secure payment page. Please complete your payment there.
                </p>
              </div>
              <iframe
                src={iframeUrl}
                className="w-full h-[600px] border border-gray-300 rounded-lg"
                title="Payment Gateway"
              />
            </CardContent>
          </Card>
        )}

        <div className="mt-6 text-center">
          <Button
            variant="outline"
            onClick={() => router.push(`/order/confirm?orderId=${orderId}`)}
          >
            Back to Order Details
          </Button>
        </div>
      </div>
    </div>
  )
}

