'use client'

import { useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'

export default function QRCodeRedirectPage() {
  const params = useParams()
  const router = useRouter()
  const slug = params.slug as string

  useEffect(() => {
    // Parse the slug format: {branch-slug}-table-{number}
    // Examples: downtown-table-1, zamalek-table-5
    const match = slug.match(/^([^-]+)-table-(\d+)$/)
    
    if (!match) {
      // Invalid format, redirect to menu
      router.push('/menu')
      return
    }

    const [, branchSlug, tableNumber] = match
    
    // Map branch slug to branch ID for legacy data
    const branchIdMap: Record<string, string> = {
      'downtown': '00000000-0000-0000-0000-000000000010',
      'zamalek': '00000000-0000-0000-0000-000000000011',
    }
    
    const branchId = branchIdMap[branchSlug.toLowerCase()]
    
    if (!branchId) {
      // Unknown branch, redirect to menu
      router.push('/menu')
      return
    }
    
    // Redirect to menu with table parameter
    router.push(`/menu?table=${branchId}-${tableNumber}`)
  }, [slug, router])

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-950">
      <div className="text-center">
        <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-orange-600 border-t-transparent mx-auto" />
        <p className="text-gray-600 dark:text-gray-400">Loading menu...</p>
      </div>
    </div>
  )
}

