'use client'

import { useEffect, useState } from 'react'
import { Sparkles } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { motion } from 'framer-motion'

interface Recommendation {
  item: string
  reason: string
  type: 'upsell' | 'personalized' | 'popular'
  price?: number
}

interface RecommendationsSectionProps {
  cartItems: Array<{ id: string; name: string; price: number }>
  menuItems: Array<{ id: string; name_en: string; price: number }>
  customerPhone?: string
  customerEmail?: string
  onAddToCart: (itemId: string) => void
  onRecommendationClick?: (itemName: string, type: string) => void
}

export function RecommendationsSection({ 
  cartItems, 
  menuItems,
  customerPhone, 
  customerEmail,
  onAddToCart,
  onRecommendationClick
}: RecommendationsSectionProps) {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (cartItems.length > 0) {
      fetchRecommendations()
    } else {
      setRecommendations([])
    }
  }, [cartItems, customerPhone, customerEmail])

  async function fetchRecommendations() {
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
      if (data.recommendations) {
        const recs = [
          ...(data.recommendations.recommendations || []),
          ...(data.recommendations.upsells || []).map((u: any) => ({
            item: u.item,
            reason: u.message,
            type: 'upsell' as const,
            price: u.price,
          })),
        ]
        // Match recommendations with actual menu items
        const matchedRecs = recs
          .map(rec => {
            const menuItem = menuItems.find(
              item => item.name_en.toLowerCase() === rec.item.toLowerCase()
            )
            if (menuItem) {
              return {
                ...rec,
                itemId: menuItem.id,
                price: menuItem.price,
              }
            }
            return null
          })
          .filter(Boolean)
          .slice(0, 3) // Show max 3 recommendations
        
        setRecommendations(matchedRecs as any)
        
        // Track recommendation views
        matchedRecs.forEach((rec: any) => {
          fetch('/api/analytics/recommendations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              recommended_item: rec.item,
              recommendation_type: rec.type,
              clicked: false,
              added_to_cart: false,
            }),
          }).catch(err => console.error('Error tracking recommendation view:', err))
        })
      }
    } catch (error) {
      console.error('Error fetching recommendations:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleAddToCart(rec: any) {
    // Track recommendation click
    try {
      await fetch('/api/analytics/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recommended_item: rec.item,
          recommendation_type: rec.type,
          clicked: true,
          added_to_cart: true,
        }),
      })
    } catch (error) {
      console.error('Error tracking recommendation:', error)
    }
    
    if (onRecommendationClick) {
      onRecommendationClick(rec.item, rec.type)
    }
    if (rec.itemId) {
      onAddToCart(rec.itemId)
    }
  }

  if (loading || recommendations.length === 0 || cartItems.length === 0) {
    return null
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-6"
    >
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="h-5 w-5 text-orange-600" />
        <h3 className="text-lg font-semibold">Recommended for You</h3>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {recommendations.map((rec, index) => (
          <Card key={index} className="border-orange-200 dark:border-orange-800">
            <CardContent className="p-4">
              <h4 className="font-semibold text-sm mb-1">{rec.item}</h4>
              {rec.price && (
                <p className="text-xs text-orange-600 font-medium mb-1">{rec.price} EGP</p>
              )}
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
                {rec.reason}
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleAddToCart(rec)}
                className="w-full"
              >
                Add to Cart
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </motion.div>
  )
}
