'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Gift, Star, History, QrCode } from 'lucide-react'
import QRCode from 'qrcode'

interface LoyaltyCard {
  id: string
  points_balance: number
  tier: string
  customers: {
    name?: string
    phone?: string
    email?: string
  }
}

interface Transaction {
  id: string
  points_change: number
  balance_after: number
  transaction_type: string
  description?: string
  created_at: string
}

export default function CustomerLoyaltyCardPage() {
  const params = useParams()
  const phone = params.phone as string
  const [card, setCard] = useState<LoyaltyCard | null>(null)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [qrCode, setQrCode] = useState<string>('')

  useEffect(() => {
    fetchLoyaltyCard()
  }, [phone])

  async function fetchLoyaltyCard() {
    setLoading(true)
    try {
      // Get loyalty card by phone
      const res = await fetch(`/api/loyalty/card-by-phone?phone=${encodeURIComponent(phone)}`)
      const data = await res.json()

      if (res.ok && data.card) {
        setCard(data.card)
        fetchTransactions(data.card.id)
        
        // Generate QR code for the loyalty card
        const qrUrl = `${window.location.origin}/loyalty/${phone}`
        const qrDataUrl = await QRCode.toDataURL(qrUrl)
        setQrCode(qrDataUrl)
      } else {
        setCard(null)
      }
    } catch (error) {
      console.error('Error fetching loyalty card:', error)
      setCard(null)
    } finally {
      setLoading(false)
    }
  }

  async function fetchTransactions(cardId: string) {
    try {
      const res = await fetch(`/api/loyalty/transactions?card_id=${cardId}`)
      const data = await res.json()

      if (res.ok) {
        setTransactions(data.transactions || [])
      }
    } catch (error) {
      console.error('Error fetching transactions:', error)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-950">
        <div className="text-center">
          <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-orange-600 border-t-transparent mx-auto" />
          <p className="text-gray-600 dark:text-gray-400">Loading loyalty card...</p>
        </div>
      </div>
    )
  }

  if (!card) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Card className="max-w-md">
          <CardContent className="p-6 text-center">
            <p className="text-gray-600 dark:text-gray-400">No loyalty card found for this phone number.</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const tierColors = {
    Silver: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200',
    Gold: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    Platinum: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50 dark:from-gray-950 dark:to-gray-900 py-8">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Loyalty Card */}
        <Card className="mb-6 border-2 border-orange-200 dark:border-orange-800 bg-gradient-to-br from-orange-500 to-red-500 text-white shadow-xl">
          <CardContent className="p-8">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h1 className="text-3xl font-bold mb-2">TasteOS</h1>
                <p className="text-orange-100">Loyalty Card</p>
              </div>
              {qrCode && (
                <div className="bg-white p-2 rounded-lg">
                  <img src={qrCode} alt="QR Code" className="w-24 h-24" />
                </div>
              )}
            </div>
            
            <div className="mb-6">
              <p className="text-orange-100 mb-1">Member</p>
              <p className="text-2xl font-semibold">
                {card.customers.name || card.customers.phone || 'Guest'}
              </p>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-100 mb-2">Points Balance</p>
                <div className="flex items-center gap-2">
                  <Gift className="h-8 w-8" />
                  <span className="text-4xl font-bold">{card.points_balance}</span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-orange-100 mb-2">Tier</p>
                <span className={`inline-block px-4 py-2 rounded-full font-semibold ${tierColors[card.tier as keyof typeof tierColors] || tierColors.Silver}`}>
                  {card.tier}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Transaction History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              Transaction History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {transactions.length === 0 ? (
              <p className="text-gray-600 dark:text-gray-400 text-center py-8">
                No transactions yet. Start ordering to earn points!
              </p>
            ) : (
              <div className="space-y-3">
                {transactions.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-800 rounded-lg"
                  >
                    <div className="flex-1">
                      <p className="font-medium">{transaction.description || 'Transaction'}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {new Date(transaction.created_at).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p
                        className={`font-semibold ${
                          transaction.points_change > 0
                            ? 'text-green-600 dark:text-green-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {transaction.points_change > 0 ? '+' : ''}
                        {transaction.points_change}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Balance: {transaction.balance_after}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

