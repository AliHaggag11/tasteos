'use client'

import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  LayoutDashboard,
  UtensilsCrossed,
  ClipboardList,
  ChefHat,
  Package,
  Gift,
  Megaphone,
  MessageSquare,
  Brain,
  Building2,
  Settings,
  LogOut,
} from 'lucide-react'
import { useEffect, useState } from 'react'

export default function AppPage() {
  const [loading, setLoading] = useState(true)
  const [cardsLoading, setCardsLoading] = useState(true)
  const [navigatingTo, setNavigatingTo] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    async function checkUser() {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()
      
      if (!user) {
        router.push('/login')
      } else {
        setLoading(false)
        // Simulate cards loading animation
        setTimeout(() => {
          setCardsLoading(false)
        }, 300)
      }
    }
    checkUser()
  }, [router])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-gray-50 via-white to-gray-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-600 border-t-transparent"></div>
      </div>
    )
  }

  const modules = [
    {
      name: 'Menu Manager',
      href: '/menu-manager',
      icon: UtensilsCrossed,
      color: 'from-purple-500 to-purple-600',
      bgGradient: 'bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900',
    },
    {
      name: 'Orders',
      href: '/orders',
      icon: ClipboardList,
      color: 'from-orange-500 to-orange-600',
      bgGradient: 'bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900',
    },
    {
      name: 'Kitchen Display',
      href: '/kitchen',
      icon: ChefHat,
      color: 'from-red-500 to-red-600',
      bgGradient: 'bg-gradient-to-br from-red-50 to-red-100 dark:from-red-950 dark:to-red-900',
    },
    {
      name: 'Inventory',
      href: '/inventory',
      icon: Package,
      color: 'from-amber-600 to-amber-700',
      bgGradient: 'bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-950 dark:to-amber-900',
    },
    {
      name: 'Loyalty',
      href: '/loyalty',
      icon: Gift,
      color: 'from-red-500 to-pink-500',
      bgGradient: 'bg-gradient-to-br from-red-50 to-pink-100 dark:from-red-950 dark:to-pink-900',
    },
    {
      name: 'Marketing',
      href: '/marketing',
      icon: Megaphone,
      color: 'from-pink-500 to-pink-600',
      bgGradient: 'bg-gradient-to-br from-pink-50 to-pink-100 dark:from-pink-950 dark:to-pink-900',
    },
    {
      name: 'Feedback',
      href: '/feedback',
      icon: MessageSquare,
      color: 'from-indigo-400 to-indigo-500',
      bgGradient: 'bg-gradient-to-br from-indigo-50 to-indigo-100 dark:from-indigo-950 dark:to-indigo-900',
    },
    {
      name: 'Insights',
      href: '/insights',
      icon: Brain,
      color: 'from-purple-500 to-pink-500',
      bgGradient: 'bg-gradient-to-br from-purple-50 to-pink-100 dark:from-purple-950 dark:to-pink-900',
    },
    {
      name: 'Branches',
      href: '/branches',
      icon: Building2,
      color: 'from-blue-500 to-blue-600',
      bgGradient: 'bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900',
    },
    {
      name: 'Settings',
      href: '/settings/payment',
      icon: Settings,
      color: 'from-gray-500 to-gray-600',
      bgGradient: 'bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-950 dark:to-gray-900',
    },
  ]

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-gray-50 via-white to-gray-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
      <nav className="border-b border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-gray-950/80 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-red-600 shadow-lg shadow-orange-500/30">
                <LayoutDashboard className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
                TasteOS
              </h1>
            </div>
            <div className="flex items-center gap-4">
              <Link
                href="/api/auth/logout"
                className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-12"
        >
          <h2 className="text-4xl font-bold tracking-tight text-gray-900 dark:text-white">
            Welcome to TasteOS
          </h2>
          <p className="mt-3 text-lg text-gray-600 dark:text-gray-400">
            Your F&B operating system is ready. Choose a module to get started.
          </p>
        </motion.div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {cardsLoading
            ? // Skeleton loading cards
              Array.from({ length: modules.length }).map((_, index) => (
                <motion.div
                  key={`skeleton-${index}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                  className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-sm"
                >
                  <div className="mb-4 h-14 w-14 rounded-xl bg-gray-200 dark:bg-gray-800 animate-pulse"></div>
                  <div className="h-6 w-32 rounded-lg bg-gray-200 dark:bg-gray-800 animate-pulse"></div>
                </motion.div>
              ))
            : // Actual module cards
              modules.map((item, index) => {
                const IconComponent = item.icon
                const isLoading = navigatingTo === item.href
                
                return (
                  <motion.div
                    key={item.name}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: index * 0.05 }}
                  >
                    <Link 
                      href={item.href}
                      onClick={() => setNavigatingTo(item.href)}
                    >
                      <motion.div
                        whileHover={!isLoading ? { scale: 1.02, y: -4 } : {}}
                        whileTap={!isLoading ? { scale: 0.98 } : {}}
                        className={`group relative overflow-hidden rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-xl dark:border-gray-800 dark:bg-gray-900 ${item.bgGradient} ${isLoading ? 'cursor-wait' : ''}`}
                      >
                        <div className="relative z-10">
                          <div className={`mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br ${item.color} shadow-md transition-transform duration-300 group-hover:scale-110`}>
                            <IconComponent className="h-7 w-7 text-white" />
                          </div>
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                            {item.name}
                          </h3>
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-black/5 opacity-0 transition-opacity duration-300 group-hover:opacity-100 dark:to-white/5"></div>
                        {isLoading && (
                          <div className="absolute inset-0 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm flex items-center justify-center rounded-2xl z-20">
                            <div className="h-8 w-8 animate-spin rounded-full border-2 border-orange-600 border-t-transparent"></div>
                          </div>
                        )}
                      </motion.div>
                    </Link>
                  </motion.div>
                )
              })
          }
        </div>
      </main>
    </div>
  )
}
