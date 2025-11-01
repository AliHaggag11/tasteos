'use client'

import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface MenuItemCardProps {
  id: string
  name: string
  description?: string
  price: number
  imageUrl?: string
  isAvailable: boolean
  isVegetarian?: boolean
  isVegan?: boolean
  isGlutenFree?: boolean
  onAddToCart: () => void
}

export function MenuItemCard({
  id,
  name,
  description,
  price,
  imageUrl,
  isAvailable,
  isVegetarian,
  isVegan,
  isGlutenFree,
  onAddToCart,
}: MenuItemCardProps) {
  // Track view when component mounts
  useEffect(() => {
    if (id) {
      fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          menu_item_id: id,
          event_type: 'view',
        }),
      }).catch(err => console.error('Analytics tracking error:', err))
    }
  }, [id])
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        "group rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition-shadow dark:border-gray-800 dark:bg-gray-900",
        !isAvailable && "opacity-60"
      )}
    >
      {imageUrl && (
        <div className="aspect-video w-full overflow-hidden bg-gray-100 dark:bg-gray-800">
          <img
            src={imageUrl}
            alt={name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </div>
      )}
      
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <h3 className="font-semibold text-lg">{name}</h3>
            {description && (
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                {description}
              </p>
            )}
          </div>
          <span className="text-lg font-bold text-orange-600 whitespace-nowrap">
            {price} EGP
          </span>
        </div>

        {(isVegetarian || isVegan || isGlutenFree) && (
          <div className="mt-3 flex gap-2">
            {isVegetarian && (
              <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-800 dark:bg-green-900 dark:text-green-200">
                Vegetarian
              </span>
            )}
            {isVegan && (
              <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-800 dark:bg-green-900 dark:text-green-200">
                Vegan
              </span>
            )}
            {isGlutenFree && (
              <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                Gluten-Free
              </span>
            )}
          </div>
        )}

        <Button
          onClick={onAddToCart}
          disabled={!isAvailable}
          className="mt-4 w-full"
        >
          {isAvailable ? 'Add to Cart' : 'Out of Stock'}
        </Button>
      </div>
    </motion.div>
  )
}

