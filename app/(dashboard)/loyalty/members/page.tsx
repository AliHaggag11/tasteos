'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Search, Gift, Star, Apple } from 'lucide-react'

interface Member {
  id: string
  points_balance: number
  tier: string
  customers: {
    phone?: string
    email?: string
    name?: string
  }
}

export default function LoyaltyMembersPage() {
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [generating, setGenerating] = useState<string | null>(null)

  async function searchMembers() {
    if (!searchQuery.trim()) {
      setMembers([])
      return
    }

    setLoading(true)
    try {
      const res = await fetch(`/api/loyalty/members/search?q=${encodeURIComponent(searchQuery)}`)
      const data = await res.json()

      if (res.ok) {
        setMembers(data.members || [])
      } else {
        console.error('Search error:', data.error)
        setMembers([])
      }
    } catch (error) {
      console.error('Error searching members:', error)
      setMembers([])
    } finally {
      setLoading(false)
    }
  }

  async function generateAppleWalletPass(cardId: string) {
    setGenerating(cardId)
    try {
      const res = await fetch('/api/apple-wallet/pass', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loyalty_card_id: cardId }),
      })

      const data = await res.json()

      if (res.ok) {
        alert('Apple Wallet pass generated! Note: For production use, you need Apple Developer certificates to generate actual .pkpass files.')
        fetchMembers()
      } else {
        alert(data.error || 'Failed to generate pass')
      }
    } catch (error) {
      console.error('Error generating pass:', error)
      alert('Failed to generate pass')
    } finally {
      setGenerating(null)
    }
  }

  async function fetchMembers() {
    if (!searchQuery.trim()) {
      setMembers([])
      return
    }

    setLoading(true)
    try {
      const res = await fetch(`/api/loyalty/members/search?q=${encodeURIComponent(searchQuery)}`)
      const data = await res.json()

      if (res.ok) {
        setMembers(data.members || [])
      } else {
        console.error('Search error:', data.error)
        setMembers([])
      }
    } catch (error) {
      console.error('Error searching members:', error)
      setMembers([])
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
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/loyalty">
              <Button variant="outline" size="sm">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold">Member Search</h1>
              <p className="mt-2 text-gray-600 dark:text-gray-400">
                Search for customer loyalty cards by phone or email
              </p>
            </div>
          </div>
        </div>

        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex gap-2">
              <Input
                placeholder="Enter phone number or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    searchMembers()
                  }
                }}
                className="flex-1"
              />
              <Button onClick={searchMembers} disabled={loading || !searchQuery.trim()}>
                <Search className="mr-2 h-4 w-4" />
                {loading ? 'Searching...' : 'Search'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {members.length > 0 && (
          <div className="space-y-4">
            {members.map((member) => (
              <Card key={member.id}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="text-lg font-semibold">
                          {member.customers.name || member.customers.phone || member.customers.email || 'Unknown'}
                        </h3>
                        <span className={`rounded-full px-2 py-1 text-xs font-medium ${
                          member.tier === 'Gold' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                          member.tier === 'Platinum' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200' :
                          'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
                        }`}>
                          {member.tier}
                        </span>
                      </div>
                      <div className="flex gap-4 text-sm text-gray-600 dark:text-gray-400">
                        {member.customers.phone && (
                          <span>📱 {member.customers.phone}</span>
                        )}
                        {member.customers.email && (
                          <span>✉️ {member.customers.email}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-center">
                        <div className="flex items-center gap-1 text-2xl font-bold text-orange-600">
                          <Gift className="h-6 w-6" />
                          {member.points_balance}
                        </div>
                        <div className="text-xs text-gray-600 dark:text-gray-400">Points</div>
                      </div>
                      <div className="flex gap-2">
                        <Link href={`/loyalty/members/${member.id}`}>
                          <Button variant="outline" size="sm">
                            View Details
                          </Button>
                        </Link>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => generateAppleWalletPass(member.id)}
                          disabled={generating === member.id}
                        >
                          <Apple className="h-4 w-4 mr-1" />
                          {generating === member.id ? 'Generating...' : 'Apple Pass'}
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {searchQuery && !loading && members.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-gray-600 dark:text-gray-400">No members found</p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}

