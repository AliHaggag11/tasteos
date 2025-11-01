'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion } from 'framer-motion'
import { MenuItemCard } from '@/components/menu/menu-item-card'
import { CartDrawer } from '@/components/cart/cart-drawer'
import { RecommendationsSection } from '@/components/recommendations/recommendations-section'
import { ShoppingCart } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

interface Category {
  id: string
  name_en: string
  name_ar?: string
  display_order: number
}

interface MenuItem {
  id: string
  name_en: string
  name_ar?: string
  description_en?: string
  description_ar?: string
  price: number
  image_url?: string
  is_available: boolean
  is_vegetarian: boolean
  is_vegan: boolean
  is_gluten_free: boolean
  category_id: string
  categories: Category
}

interface CartItem {
  id: string
  name: string
  price: number
  quantity: number
  image_url?: string
}

export default function MenuPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [items, setItems] = useState<MenuItem[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [cart, setCart] = useState<CartItem[]>([])
  const [isCartOpen, setIsCartOpen] = useState(false)

  useEffect(() => {
    fetchMenuData()
    
    // Set up realtime subscription for menu availability changes
    const supabase = createClient()
    
    // Realtime for menu items availability
    const menuChannel = supabase
      .channel('menu-availability-channel')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'menu_items',
        },
        (payload) => {
          // Refresh menu when item availability changes
          fetchMenuData()
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'branch_item_availability',
        },
        (payload) => {
          // Refresh menu when branch-specific availability changes
          fetchMenuData()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(menuChannel)
    }
  }, [])

  // Store table information from URL params in localStorage for checkout
  useEffect(() => {
    const tableParam = searchParams.get('table')
    if (tableParam) {
      localStorage.setItem('tableInfo', tableParam)
    }
  }, [searchParams])

  async function fetchMenuData() {
    try {
      const [itemsRes, categoriesRes] = await Promise.all([
        fetch('/api/menu/items'),
        fetch('/api/menu/categories'),
      ])

      const itemsData = await itemsRes.json()
      const categoriesData = await categoriesRes.json()

      setItems(itemsData.items || [])
      setCategories(categoriesData.categories || [])
    } catch (error) {
      console.error('Error fetching menu:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredItems = selectedCategory
    ? items.filter((item) => item.category_id === selectedCategory)
    : items

  const groupedByCategory = categories.map((category) => ({
    ...category,
    items: items.filter((item) => item.category_id === category.id),
  }))

  function addToCart(item: MenuItem) {
    // Track add-to-cart event
    fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        menu_item_id: item.id,
        event_type: 'add_to_cart',
        quantity: 1,
      }),
    }).catch(err => console.error('Analytics tracking error:', err))
    
    setCart((prevCart) => {
      const existingItem = prevCart.find((cartItem) => cartItem.id === item.id)
      if (existingItem) {
        return prevCart.map((cartItem) =>
          cartItem.id === item.id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        )
      }
      return [
        ...prevCart,
        {
          id: item.id,
          name: item.name_en,
          price: Number(item.price),
          quantity: 1,
          image_url: item.image_url,
        },
      ]
    })
    setIsCartOpen(true)
  }

  function updateQuantity(id: string, quantity: number) {
    if (quantity <= 0) {
      removeFromCart(id)
      return
    }
    setCart((prevCart) =>
      prevCart.map((item) => (item.id === id ? { ...item, quantity } : item))
    )
  }

  function removeFromCart(id: string) {
    setCart((prevCart) => prevCart.filter((item) => item.id !== id))
  }

  function addToCartByItemId(itemId: string) {
    const menuItem = items.find(item => item.id === itemId)
    if (menuItem) {
      addToCart(menuItem)
    }
  }

  function handleRecommendationClick(itemName: string, type: string) {
    // Track recommendation view (already tracked on click)
    console.log('Recommendation clicked:', { itemName, type })
  }

  function handleCheckout() {
    // Save cart to localStorage for checkout page
    localStorage.setItem('cart', JSON.stringify(cart))
    router.push('/order/checkout')
  }

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0)

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-orange-600 border-t-transparent mx-auto" />
          <p className="text-gray-600 dark:text-gray-400">Loading menu...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Menu</h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              Browse our delicious selection
            </p>
          </div>
          <button
            onClick={() => setIsCartOpen(true)}
            className="relative p-3 rounded-lg bg-gradient-to-r from-orange-600 to-red-600 text-white hover:from-orange-700 hover:to-red-700"
          >
            <ShoppingCart className="h-6 w-6" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-6 w-6 flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Category Filter */}
      {categories.length > 0 && (
        <div className="border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
          <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex gap-2 overflow-x-auto pb-2">
              <button
                onClick={() => setSelectedCategory(null)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  selectedCategory === null
                    ? 'bg-gradient-to-r from-orange-600 to-red-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
                }`}
              >
                All Items
              </button>
              {categories.map((category) => (
                <button
                  key={category.id}
                  onClick={() => setSelectedCategory(category.id)}
                  className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                    selectedCategory === category.id
                      ? 'bg-gradient-to-r from-orange-600 to-red-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
                  }`}
                >
                  {category.name_en}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Menu Items */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {filteredItems.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600 dark:text-gray-400">No items available</p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => (
              <MenuItemCard
                key={item.id}
                id={item.id}
                name={item.name_en}
                description={item.description_en}
                price={item.price}
                imageUrl={item.image_url}
                isAvailable={item.is_available}
                isVegetarian={item.is_vegetarian}
                isVegan={item.is_vegan}
                isGlutenFree={item.is_gluten_free}
                onAddToCart={() => addToCart(item)}
              />
            ))}
          </div>
        )}

        {/* Recommendations Section */}
        {cart.length > 0 && (
          <RecommendationsSection
            cartItems={cart}
            menuItems={items}
            onAddToCart={addToCartByItemId}
            onRecommendationClick={handleRecommendationClick}
          />
        )}
      </main>

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        menuItems={items}
        onUpdateQuantity={updateQuantity}
        onRemove={removeFromCart}
        onCheckout={handleCheckout}
        onAddItem={addToCartByItemId}
      />
    </div>
  )
}

