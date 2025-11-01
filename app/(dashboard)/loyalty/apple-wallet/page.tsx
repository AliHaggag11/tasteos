'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Apple, Download, Info } from 'lucide-react'

interface AppleWalletPass {
  id: string
  pass_serial_number: string
  pass_url: string
  created_at: string
    loyalty_cards: {
      points_balance: number
      tier: string
      customers: {
        name?: string
        phone?: string
      }
    }
}

export default function AppleWalletPage() {
  const [passes, setPasses] = useState<AppleWalletPass[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState<string | null>(null)

  useEffect(() => {
    fetchPasses()
  }, [])

  async function fetchPasses() {
    setLoading(true)
    try {
      const res = await fetch('/api/apple-wallet/passes')
      const data = await res.json()

      if (res.ok) {
        setPasses(data.passes || [])
      }
    } catch (error) {
      console.error('Error fetching passes:', error)
    } finally {
      setLoading(false)
    }
  }

  async function generatePass(loyaltyCardId: string) {
    setGenerating(loyaltyCardId)
    try {
      const res = await fetch('/api/apple-wallet/pass', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loyalty_card_id: loyaltyCardId }),
      })

      const data = await res.json()

      if (res.ok) {
        alert('Pass generated! Note: For production, you need Apple certificates to generate actual .pkpass files.')
        fetchPasses()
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
              <h1 className="text-3xl font-bold">Apple Wallet Integration</h1>
              <p className="mt-2 text-gray-600 dark:text-gray-400">
                Generate Apple Wallet passes for loyalty cards
              </p>
            </div>
          </div>
        </div>

        <Card className="mb-6 border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-900/10">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <Info className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h3 className="font-semibold mb-2">Setup Required</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  To generate actual .pkpass files for Apple Wallet, you need:
                </p>
                <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-1 list-disc list-inside">
                  <li>Apple Developer account ($99/year)</li>
                  <li>Pass Type ID registered in Apple Developer Portal</li>
                  <li>Pass Type ID certificate (.p12 file)</li>
                  <li>WWDR (Apple Worldwide Developer Relations) certificate</li>
                  <li>Pass signing library (node-passbook or similar)</li>
                </ul>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-3">
                  <a
                    href="https://developer.apple.com/documentation/walletpasses"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    Learn more about Apple Wallet passes →
                  </a>
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {loading ? (
          <div className="text-center py-12">
            <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-orange-600 border-t-transparent mx-auto" />
            <p className="text-gray-600 dark:text-gray-400">Loading passes...</p>
          </div>
        ) : passes.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-24">
              <Apple className="h-16 w-16 text-gray-400 mb-4" />
              <p className="text-xl text-gray-600 dark:text-gray-400 mb-4">
                No Apple Wallet passes generated yet
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-500 text-center max-w-md">
                Generate passes from the member search page by selecting a member and clicking "Generate Apple Wallet Pass"
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {passes.map((pass) => (
              <Card key={pass.id}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Apple className="h-5 w-5 text-gray-600" />
                        <h3 className="text-lg font-semibold">
                          {pass.loyalty_cards.customers?.name || pass.loyalty_cards.customers?.phone || 'Member'}
                        </h3>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 dark:text-gray-400">
                        <div>
                          <span className="font-medium">Serial Number:</span>{' '}
                          <span className="font-mono text-xs">{pass.pass_serial_number}</span>
                        </div>
                        <div>
                          <span className="font-medium">Points:</span>{' '}
                          <span className="font-semibold">{pass.loyalty_cards.points_balance}</span>
                        </div>
                        <div>
                          <span className="font-medium">Tier:</span>{' '}
                          <span>{pass.loyalty_cards.tier}</span>
                        </div>
                        <div>
                          <span className="font-medium">Created:</span>{' '}
                          <span>{new Date(pass.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <a href={pass.pass_url} target="_blank" rel="noopener noreferrer">
                        <Button variant="outline" size="sm">
                          <Download className="h-4 w-4 mr-2" />
                          Download Pass
                        </Button>
                      </a>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

