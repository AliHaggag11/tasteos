'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Clock, CheckCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

interface OrderItem {
  id: string
  item_name: string
  quantity: number
  special_requests?: string
}

interface Order {
  id: string
  order_number: string
  status: string
  created_at: string
  order_items: OrderItem[]
  table?: {
    table_number: string
  }
  special_requests?: string
}

export default function KitchenPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [filter, setFilter] = useState<'pending' | 'preparing' | 'ready'>('pending')

  useEffect(() => {
    const supabase = createClient()
    
    // Initial fetch
    fetchOrders()
    
    // Set up realtime subscription for orders
    const channel = supabase
      .channel('kitchen-orders-channel')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `status=eq.${filter}`,
        },
        (payload) => {
          // Refresh orders when any change occurs (INSERT, UPDATE, DELETE)
          fetchOrders()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [filter])

  async function fetchOrders() {
    try {
      const res = await fetch(`/api/orders?status=${filter}`)
      const data = await res.json()
      setOrders(data.orders || [])
    } catch (error) {
      console.error('Error fetching orders:', error)
    }
  }

  async function updateStatus(orderId: string, newStatus: string) {
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      
      if (res.ok) {
        fetchOrders()
      }
    } catch (error) {
      console.error('Error updating order:', error)
    }
  }

  function getTimeElapsed(createdAt: string) {
    const now = new Date()
    const created = new Date(createdAt)
    const diffMs = now.getTime() - created.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    
    if (diffMins < 1) return 'Just now'
    if (diffMins === 1) return '1 min ago'
    return `${diffMins} mins ago`
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 sticky top-0 z-10">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold">Kitchen Display</h1>
            <div className="flex gap-2">
              <button
                onClick={() => setFilter('pending')}
                className={`px-4 py-2 rounded-lg font-medium ${
                  filter === 'pending'
                    ? 'bg-orange-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                New Orders
              </button>
              <button
                onClick={() => setFilter('preparing')}
                className={`px-4 py-2 rounded-lg font-medium ${
                  filter === 'preparing'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Preparing
              </button>
              <button
                onClick={() => setFilter('ready')}
                className={`px-4 py-2 rounded-lg font-medium ${
                  filter === 'ready'
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Ready
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Orders Grid */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {orders.length === 0 ? (
          <div className="flex items-center justify-center py-24">
            <div className="text-center">
              <Clock className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <p className="text-xl text-gray-600 dark:text-gray-400">No orders</p>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence>
              {orders.map((order) => (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="rounded-xl border border-gray-200 bg-white p-6 shadow-lg dark:border-gray-800 dark:bg-gray-900"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-bold">{order.order_number}</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {getTimeElapsed(order.created_at)}
                      </p>
                    </div>
                    {order.table && (
                      <div className="rounded-full bg-orange-100 px-3 py-1 text-sm font-semibold text-orange-800 dark:bg-orange-900 dark:text-orange-200">
                        Table {order.table.table_number}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 mb-4">
                    {order.order_items.map((item) => (
                      <div key={item.id} className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <p className="font-medium">
                            {item.quantity}x {item.item_name}
                          </p>
                          {item.special_requests && (
                            <p className="text-sm text-gray-600 dark:text-gray-400 italic">
                              Note: {item.special_requests}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {order.special_requests && (
                    <div className="mb-4 rounded-lg bg-yellow-50 p-3 dark:bg-yellow-900/20">
                      <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                        {order.special_requests}
                      </p>
                    </div>
                  )}

                  <div className="flex gap-2">
                    {filter === 'pending' && (
                      <Button
                        onClick={() => updateStatus(order.id, 'preparing')}
                        className="flex-1"
                      >
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Start
                      </Button>
                    )}
                    {filter === 'preparing' && (
                      <Button
                        onClick={() => updateStatus(order.id, 'ready')}
                        className="flex-1 bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Mark Ready
                      </Button>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </main>
    </div>
  )
}

