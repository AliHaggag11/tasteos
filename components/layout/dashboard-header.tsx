'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard,
  UtensilsCrossed,
  ClipboardList,
  ChefHat,
  Package,
  Gift,
  Megaphone,
  MessageSquare,
  Building2,
  Settings,
  LogOut,
  Grid3x3,
  X,
  Brain,
} from 'lucide-react'

interface Module {
  name: string
  href: string
  icon: any
  color: string
  bgGradient: string
}

const modules: Module[] = [
  {
    name: 'Dashboard',
    href: '/app',
    icon: LayoutDashboard,
    color: 'from-blue-500 to-blue-600',
    bgGradient: 'bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900',
  },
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
    href: '/settings',
    icon: Settings,
    color: 'from-gray-500 to-gray-600',
    bgGradient: 'bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-950 dark:to-gray-900',
  },
]

export default function DashboardHeader() {
  const [isLauncherOpen, setIsLauncherOpen] = useState(false)
  const pathname = usePathname()

  const currentModule = modules.find(m => pathname?.startsWith(m.href))

  return (
    <nav className="sticky top-0 z-50 border-b border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-gray-950/80 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/app" className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-red-600 shadow-lg shadow-orange-500/30">
                <LayoutDashboard className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
                TasteOS
              </h1>
            </Link>
            
            {/* Module Launcher Button */}
            <div className="relative">
              <button
                onClick={() => setIsLauncherOpen(!isLauncherOpen)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                <Grid3x3 className="h-4 w-4" />
                <span className="hidden sm:inline">Modules</span>
                {currentModule && (
                  <span className="hidden md:inline text-xs text-gray-500 dark:text-gray-400">
                    • {currentModule.name}
                  </span>
                )}
              </button>

              {/* Module Launcher Dropdown */}
              <AnimatePresence>
                {isLauncherOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setIsLauncherOpen(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: -10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      className="absolute left-0 top-full mt-2 z-50 w-[90vw] max-w-4xl rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-xl"
                    >
                      <div className="p-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          All Modules
                        </h3>
                        <button
                          onClick={() => setIsLauncherOpen(false)}
                          className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                        >
                          <X className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                        </button>
                      </div>
                      <div className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 max-h-[60vh] overflow-y-auto">
                        {modules.map((module) => {
                          const IconComponent = module.icon
                          const isActive = pathname?.startsWith(module.href)
                          
                          return (
                            <Link
                              key={module.name}
                              href={module.href}
                              onClick={() => setIsLauncherOpen(false)}
                            >
                              <motion.div
                                whileHover={{ scale: 1.02, y: -2 }}
                                whileTap={{ scale: 0.98 }}
                                className={`group relative overflow-hidden rounded-lg border p-4 transition-all duration-200 cursor-pointer ${
                                  isActive
                                    ? 'border-orange-500 dark:border-orange-500 ring-2 ring-orange-500/20'
                                    : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700'
                                } ${module.bgGradient}`}
                              >
                                <div className="relative z-10">
                                  <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br ${module.color} shadow-md transition-transform duration-200 group-hover:scale-110`}>
                                    <IconComponent className="h-5 w-5 text-white" />
                                  </div>
                                  <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                                    {module.name}
                                  </h4>
                                </div>
                                {isActive && (
                                  <div className="absolute top-2 right-2 h-2 w-2 rounded-full bg-orange-500" />
                                )}
                              </motion.div>
                            </Link>
                          )
                        })}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/api/auth/logout"
              className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </Link>
          </div>
        </div>
      </div>
    </nav>
  )
}

