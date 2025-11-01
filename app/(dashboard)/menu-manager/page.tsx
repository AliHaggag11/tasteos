import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'

export default function MenuManagerPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50 dark:bg-gray-950">
      <nav className="border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <Link href="/app" className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
              TasteOS
            </Link>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl w-full px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Menu Manager</h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              Manage your menu items and categories
            </p>
          </div>
          <Button className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Add Item
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <h3 className="text-lg font-semibold">Categories</h3>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Manage menu categories
            </p>
            <Link href="/menu-manager/categories">
              <Button variant="outline" className="mt-4">
                Manage Categories
              </Button>
            </Link>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <h3 className="text-lg font-semibold">Menu Items</h3>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Add and edit menu items
            </p>
            <Link href="/menu-manager/items">
              <Button variant="outline" className="mt-4">
                Manage Items
              </Button>
            </Link>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <h3 className="text-lg font-semibold">QR Codes</h3>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Generate table QR codes
            </p>
            <Link href="/menu-manager/qr">
              <Button variant="outline" className="mt-4">
                Manage QR Codes
              </Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}

