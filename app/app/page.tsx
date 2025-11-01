import { redirect } from 'next/navigation'
import { getUser } from '@/lib/utils/auth'
import Link from 'next/link'

export default async function AppPage() {
  const user = await getUser()
  
  if (!user) {
    redirect('/login')
  }
  
  return (
    <div className="flex min-h-screen flex-col bg-gray-50 dark:bg-gray-950">
      <nav className="border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <h1 className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
              TasteOS
            </h1>
            <div className="flex items-center gap-4">
              <Link
                href="/api/auth/logout"
                className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                Logout
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <h2 className="text-3xl font-bold">Welcome to TasteOS</h2>
          <p className="mt-4 text-gray-600 dark:text-gray-400">
            Your F&B operating system is ready. Choose a module to get started:
          </p>
          
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { name: 'Menu Manager', href: '/menu-manager', icon: '🍽️' },
              { name: 'Orders', href: '/orders', icon: '📋' },
              { name: 'Kitchen Display', href: '/kitchen', icon: '👨‍🍳' },
              { name: 'Inventory', href: '/inventory', icon: '📦' },
              { name: 'Loyalty', href: '/loyalty', icon: '🎁' },
              { name: 'Marketing', href: '/marketing', icon: '📢' },
              { name: 'Feedback', href: '/feedback', icon: '💬' },
              { name: 'Insights', href: '/insights', icon: '🤖' },
              { name: 'Branches', href: '/branches', icon: '🏢' },
              { name: 'Settings', href: '/settings/payment', icon: '⚙️' },
            ].map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-4 hover:border-orange-500 hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
              >
                <span className="text-2xl">{item.icon}</span>
                <span className="font-medium">{item.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
