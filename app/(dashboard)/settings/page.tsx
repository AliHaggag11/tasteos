import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { getOrganization } from '@/lib/utils/org-context'
import { hasAccess } from '@/lib/utils/auth'

export default async function SettingsPage() {
  const org = await getOrganization()
  
  if (!org) {
    redirect('/app')
  }
  
  const access = await hasAccess(org.id, 'owner')
  
  if (!access) {
    redirect('/app?error=insufficient_permissions')
  }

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
        <h1 className="text-3xl font-bold mb-6">Settings</h1>
        <Card>
          <CardHeader>
            <CardTitle>Organization Settings</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 dark:text-gray-400">
              Settings page - Only accessible to owners
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
