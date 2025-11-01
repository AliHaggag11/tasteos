'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Gift, TrendingUp, Users } from 'lucide-react'

export default function LoyaltyPage() {
  const [stats, setStats] = useState({
    activeMembers: 0,
    pointsRedeemed: 0,
    redemptionRate: 0,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
  }, [])

  async function fetchStats() {
    setLoading(true)
    try {
      const res = await fetch('/api/loyalty/stats')
      const data = await res.json()
      
      setStats(data.stats || { activeMembers: 0, pointsRedeemed: 0, redemptionRate: 0 })
    } catch (error) {
      console.error('Error fetching stats:', error)
    } finally {
      setLoading(false)
    }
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
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Loyalty Program</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Manage rewards and track customer loyalty
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-orange-600" />
                Active Members
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="h-12 w-12 animate-spin rounded-full border-4 border-orange-600 border-t-transparent" />
              ) : (
                <>
                  <p className="text-3xl font-bold">{stats.activeMembers}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">Total loyalty members</p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Gift className="h-5 w-5 text-orange-600" />
                Points Redeemed
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="h-12 w-12 animate-spin rounded-full border-4 border-orange-600 border-t-transparent" />
              ) : (
                <>
                  <p className="text-3xl font-bold">{stats.pointsRedeemed}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">This month</p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-orange-600" />
                Redemption Rate
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="h-12 w-12 animate-spin rounded-full border-4 border-orange-600 border-t-transparent" />
              ) : (
                <>
                  <p className="text-3xl font-bold">{stats.redemptionRate}%</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">Average redemption</p>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Loyalty Rules</CardTitle>
              <CardDescription>
                Configure how customers earn points
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/loyalty/rules">
                <Button variant="outline">
                  Manage Rules
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Member Search</CardTitle>
              <CardDescription>
                Look up customer loyalty cards
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/loyalty/members">
                <Button variant="outline">
                  Search Members
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Apple Wallet</CardTitle>
              <CardDescription>
                Generate and manage Apple Wallet passes
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/loyalty/apple-wallet">
                <Button variant="outline">
                  Manage Passes
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
