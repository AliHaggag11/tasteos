'use client'

import { useEffect, useState } from 'react'
import { Sparkles, Plus } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { motion } from 'framer-motion'

interface UpsellItem {
  item: string
  price: number
  message: string
  itemId?: string
}

interface CartUpsellsProps {
  cartItems: Array<{ id: string; name: string; price: number }>
  menuItems: Array<{ id: string; name_en: string; price: number }>
  customerPhone?: string
  customerEmail?: string
  onAddItem: (itemId: string) => void
}

export function CartUpsells({
  cartItems,
  menuItems,
  customerPhone,
  customerEmail,
  onAddItem,
}: CartUpsellsProps) {
  const [upsells, setUpsells] = useState<UpsellItem[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (cartItems.length > 0) {
      fetchUpsells()
    }
  }, [cartItems, customerPhone, customerEmail])

  async function fetchUpsells() {
    setLoading(true)
    try {
      const res = await fetch('/api/ai/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cartItems,
          customerPhone,
          customerEmail,
        }),
      })

      const data = await res.json()
      if (data.recommendations?.upsells) {
        // Match upsells with menu items
        const matchedUpsells = data.recommendations.upsells
          .map((upsell: any) => {
            const menuItem = menuItems.find(
              item => item.name_en.toLowerCase() === upsell.item.toLowerCase()
            )
            if (menuItem) {
              return {
                ...upsell,
                itemId: menuItem.id,
                price: menuItem.price,
              }
            }
            return null
          })
          .filter(Boolean)
          .slice(0, 2) // Show max 2 upsells in cart
        
        setUpsells(matchedUpsells)
        
        // Track upsell views
        matchedUpsells.forEach((upsell: any) => {
          fetch('/api/analytics/recommendations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              recommended_item: upsell.item,
              recommendation_type: 'upsell',
              clicked: false,
              added_to_cart: false,
            }),
          }).catch(err => console.error('Error tracking upsell view:', err))
        })
      }
    } catch (error) {
      console.error('Error fetching upsells:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleAddUpsell(upsell: UpsellItem) {
    // Track upsell click
    try {
      await fetch('/api/analytics/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recommended_item: upsell.item,
          recommendation_type: 'upsell',
          clicked: true,
          added_to_cart: true,
        }),
      })
    } catch (error) {
      console.error('Error tracking upsell:', error)
    }

    if (upsell.itemId) {
      onAddItem(upsell.itemId)
    }
  }

  if (loading || upsells.length === 0 || cartItems.length === 0) {
    return null
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-4"
    >
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="h-4 w-4 text-orange-600" />
        <h3 className="text-sm font-semibold">Add These Too?</h3>
      </div>
      <div className="space-y-2">
        {upsells.map((upsell, index) => (
          <Card key={index} className="border-orange-200 dark:border-orange-800 bg-orange-50/50 dark:bg-orange-900/10">
            <CardContent className="p-3">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h4 className="font-semibold text-sm">{upsell.item}</h4>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                    {upsell.message}
                  </p>
                  <p className="text-sm font-medium text-orange-600 mt-1">
                    {upsell.price} EGP
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleAddUpsell(upsell)}
                  className="ml-3"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </motion.div>
  )
}

