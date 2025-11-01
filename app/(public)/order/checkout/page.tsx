'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function CheckoutPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [loading, setLoading] = useState(false)
  const [orderType, setOrderType] = useState<'dine-in' | 'takeaway' | 'delivery'>('dine-in')
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card'>('cash')
  const [customerInfo, setCustomerInfo] = useState({
    name: '',
    phone: '',
    email: '',
    tableNumber: '',
    deliveryAddress: '',
  })
  const [specialRequests, setSpecialRequests] = useState('')
  const [loyaltyPoints, setLoyaltyPoints] = useState(0)
  const [pointsToRedeem, setPointsToRedeem] = useState(0)
  const [loyaltyCardId, setLoyaltyCardId] = useState<string | null>(null)
  const [checkingLoyalty, setCheckingLoyalty] = useState(false)

  // Get cart items from localStorage or query params
  const cartItems = JSON.parse(localStorage.getItem('cart') || '[]')

  const subtotal = cartItems.reduce((sum: number, item: any) => sum + (item.price * item.quantity), 0)
  const tax = subtotal * 0.14
  // 100 points = 10 EGP discount
  const pointsDiscount = (pointsToRedeem / 100) * 10
  const total = Math.max(0, subtotal + tax - pointsDiscount)

  // Load table information from localStorage (set when accessing menu via QR code)
  useEffect(() => {
    const tableInfo = localStorage.getItem('tableInfo')
    if (tableInfo && orderType === 'dine-in') {
      // Parse format: {branchId}-{tableNumber}
      const match = tableInfo.match(/^([^-]+)-(\d+)$/)
      if (match) {
        const [, branchId, tableNumber] = match
        // Store both branch ID and table number
        localStorage.setItem('branchId', branchId)
        setCustomerInfo(prev => ({ ...prev, tableNumber }))
      }
    }
  }, [orderType])

  // Check loyalty balance when phone/email changes
  useEffect(() => {
    if (customerInfo.phone || customerInfo.email) {
      checkLoyaltyBalance()
    } else {
      setLoyaltyPoints(0)
      setPointsToRedeem(0)
      setLoyaltyCardId(null)
    }
  }, [customerInfo.phone, customerInfo.email])

  async function checkLoyaltyBalance() {
    if (!customerInfo.phone && !customerInfo.email) return
    
    setCheckingLoyalty(true)
    try {
      const res = await fetch('/api/loyalty/check-balance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: customerInfo.phone || undefined,
          email: customerInfo.email || undefined,
        }),
      })
      
      const data = await res.json()
      
      if (res.ok && data.hasCard) {
        setLoyaltyPoints(data.points)
        setLoyaltyCardId(data.cardId)
      } else {
        setLoyaltyPoints(0)
        setLoyaltyCardId(null)
        setPointsToRedeem(0)
      }
    } catch (error) {
      console.error('Error checking loyalty balance:', error)
      setLoyaltyPoints(0)
      setLoyaltyCardId(null)
      setPointsToRedeem(0)
    } finally {
      setCheckingLoyalty(false)
    }
  }

  async function handlePlaceOrder() {
    if (!customerInfo.phone && !customerInfo.email) {
      alert('Please provide at least a phone number or email')
      return
    }

    setLoading(true)

    try {
      // Get branch ID from localStorage (set when accessing via QR code) or default to first branch
      let branchId = localStorage.getItem('branchId')
      
      if (!branchId) {
        const branchRes = await fetch('/api/branches')
        const branchData = await branchRes.json()
        branchId = branchData.branches?.[0]?.id
      }

      if (!branchId) {
        throw new Error('No branch available')
      }

      // Only include table_id if it's not empty
      const tableId = orderType === 'dine-in' && customerInfo.tableNumber 
        ? customerInfo.tableNumber.trim() || undefined 
        : undefined

      const orderData = {
        branch_id: branchId,
        order_type: orderType,
        items: cartItems.map((item: any) => ({
          menu_item_id: item.id,
          item_name: item.name,
          quantity: item.quantity,
          price: item.price,
        })),
        customer_name: customerInfo.name || undefined,
        customer_phone: customerInfo.phone || undefined,
        customer_email: customerInfo.email?.trim() || undefined,
        table_id: tableId,
        special_requests: specialRequests || undefined,
        points_redeemed: pointsToRedeem > 0 && loyaltyCardId ? pointsToRedeem : undefined,
        loyalty_card_id: pointsToRedeem > 0 && loyaltyCardId ? loyaltyCardId : undefined,
      }

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to create order')
      }

      // Clear cart
      localStorage.removeItem('cart')

      // If card payment, redirect to payment page
      if (paymentMethod === 'card') {
        router.push(`/order/payment?orderId=${data.order.id}`)
      } else {
        // Cash payment - confirm immediately
        router.push(`/order/confirm?orderId=${data.order.id}`)
      }
    } catch (error: any) {
      alert(error.message || 'Failed to place order')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 py-8">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold mb-6">Checkout</h1>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Order Type</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    value="dine-in"
                    checked={orderType === 'dine-in'}
                    onChange={(e) => setOrderType(e.target.value as any)}
                    className="w-4 h-4"
                  />
                  <span>Dine In</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    value="takeaway"
                    checked={orderType === 'takeaway'}
                    onChange={(e) => setOrderType(e.target.value as any)}
                    className="w-4 h-4"
                  />
                  <span>Takeaway</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    value="delivery"
                    checked={orderType === 'delivery'}
                    onChange={(e) => setOrderType(e.target.value as any)}
                    className="w-4 h-4"
                  />
                  <span>Delivery</span>
                </label>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Contact Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    value={customerInfo.name}
                    onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })}
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone *</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={customerInfo.phone}
                    onChange={(e) => setCustomerInfo({ ...customerInfo, phone: e.target.value })}
                    placeholder="01xxxxxxxxx"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={customerInfo.email}
                    onChange={(e) => setCustomerInfo({ ...customerInfo, email: e.target.value })}
                    placeholder="you@example.com"
                  />
                </div>
                {orderType === 'dine-in' && (
                  <div>
                    <Label htmlFor="table">Table Number</Label>
                    <Input
                      id="table"
                      value={customerInfo.tableNumber}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, tableNumber: e.target.value })}
                      placeholder="Table 5"
                    />
                  </div>
                )}
                {orderType === 'delivery' && (
                  <div>
                    <Label htmlFor="address">Delivery Address</Label>
                    <Input
                      id="address"
                      value={customerInfo.deliveryAddress}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, deliveryAddress: e.target.value })}
                      placeholder="Street address, City"
                    />
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Payment Method</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    value="cash"
                    checked={paymentMethod === 'cash'}
                    onChange={(e) => setPaymentMethod(e.target.value as 'cash' | 'card')}
                    className="w-4 h-4"
                  />
                  <span>Cash on Delivery / At Restaurant</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    value="card"
                    checked={paymentMethod === 'card'}
                    onChange={(e) => setPaymentMethod(e.target.value as 'cash' | 'card')}
                    className="w-4 h-4"
                  />
                  <span>Credit/Debit Card (Online Payment)</span>
                </label>
                {paymentMethod === 'card' && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                    You will be redirected to a secure payment page to complete your order.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Special Requests</CardTitle>
              </CardHeader>
              <CardContent>
                <textarea
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  placeholder="Any special instructions..."
                  className="w-full p-3 border border-gray-300 rounded-lg"
                  rows={3}
                />
              </CardContent>
            </Card>
          </div>

          <div>
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  {cartItems.map((item: any) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span>{item.name} × {item.quantity}</span>
                      <span>{(item.price * item.quantity).toFixed(2)} EGP</span>
                    </div>
                  ))}
                </div>
                {loyaltyPoints > 0 && (
                  <Card className="mb-4 border-orange-200 dark:border-orange-800 bg-orange-50/50 dark:bg-orange-900/10">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="text-sm font-medium">🎁 Loyalty Points Available</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">
                            {loyaltyPoints} points (100 points = 10 EGP discount)
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          min="0"
                          max={loyaltyPoints}
                          step="100"
                          value={pointsToRedeem || ''}
                          onChange={(e) => {
                            const value = Math.min(Math.max(Number(e.target.value) || 0, 0), loyaltyPoints)
                            setPointsToRedeem(value)
                          }}
                          placeholder="Points to redeem"
                          className="flex-1"
                          disabled={checkingLoyalty}
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPointsToRedeem(0)}
                          disabled={pointsToRedeem === 0 || checkingLoyalty}
                        >
                          Clear
                        </Button>
                      </div>
                      {pointsToRedeem > 0 && (
                        <p className="text-sm text-green-600 dark:text-green-400 mt-2">
                          -{pointsDiscount.toFixed(2)} EGP discount applied
                        </p>
                      )}
                    </CardContent>
                  </Card>
                )}
                {checkingLoyalty && (
                  <div className="mb-4 text-sm text-gray-600 dark:text-gray-400">
                    Checking loyalty points...
                  </div>
                )}
                <div className="border-t border-gray-200 dark:border-gray-800 pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Subtotal</span>
                    <span>{subtotal.toFixed(2)} EGP</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>VAT (14%)</span>
                    <span>{tax.toFixed(2)} EGP</span>
                  </div>
                  {pointsToRedeem > 0 && (
                    <div className="flex justify-between text-sm text-green-600 dark:text-green-400">
                      <span>Loyalty Points Discount</span>
                      <span>-{pointsDiscount.toFixed(2)} EGP</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-lg pt-2 border-t border-gray-200 dark:border-gray-800">
                    <span>Total</span>
                    <span>{total.toFixed(2)} EGP</span>
                  </div>
                </div>
                <Button
                  onClick={handlePlaceOrder}
                  className="w-full"
                  size="lg"
                  disabled={loading || cartItems.length === 0}
                >
                  {loading ? 'Placing Order...' : 'Place Order'}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

