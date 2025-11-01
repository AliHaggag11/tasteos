'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { MessageSquare, TrendingUp, Star } from 'lucide-react'

interface Feedback {
  id: string
  rating: number
  comment: string
  visibility: string
  category_tags: string[] | null
  created_at: string
  customers: {
    name: string
    phone: string
    email: string | null
  } | null
  orders: {
    order_number: string
  } | null
}

export default function FeedbackPage() {
  const [stats, setStats] = useState({
    averageRating: 0,
    totalReviews: 0,
    happinessIndex: 0,
  })
  const [recentFeedback, setRecentFeedback] = useState<Feedback[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    setLoading(true)
    try {
      const [statsRes, feedbackRes] = await Promise.all([
        fetch('/api/feedback/stats'),
        fetch('/api/feedback?limit=5'),
      ])
      
      const statsData = await statsRes.json()
      const feedbackData = await feedbackRes.json()
      
      setStats(statsData.stats || { averageRating: 0, totalReviews: 0, happinessIndex: 0 })
      setRecentFeedback(feedbackData.feedback || [])
    } catch (error) {
      console.error('Error fetching data:', error)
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
          <h1 className="text-3xl font-bold">Customer Feedback</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Monitor reviews and analyze sentiment
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3 mb-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="h-5 w-5 text-yellow-500" />
                Average Rating
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{stats.averageRating.toFixed(1)}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">Out of 5.0</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-orange-600" />
                Total Reviews
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{stats.totalReviews}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">This month</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-green-600" />
                Happiness Index
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{stats.happinessIndex}%</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">Customer satisfaction</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Recent Feedback</CardTitle>
            <CardDescription>
              Latest customer reviews
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-12">
                <div className="h-12 w-12 animate-spin rounded-full border-4 border-orange-600 border-t-transparent mx-auto mb-4" />
                <p className="text-gray-600 dark:text-gray-400">Loading feedback...</p>
              </div>
            ) : recentFeedback.length === 0 ? (
              <div className="text-center py-12">
                <MessageSquare className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 dark:text-gray-400">No feedback yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {recentFeedback.map((feedback) => (
                  <div key={feedback.id} className="border-b border-gray-200 dark:border-gray-800 pb-4 last:border-0">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-semibold">{feedback.customers?.name || 'Anonymous'}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {new Date(feedback.created_at).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </p>
                      </div>
                      <div className="flex text-yellow-500">
                        {'★'.repeat(feedback.rating)}
                      </div>
                    </div>
                    <p className="text-gray-700 dark:text-gray-300">{feedback.comment}</p>
                    {feedback.orders && (
                      <p className="text-sm text-gray-500 mt-2">
                        Order: {feedback.orders.order_number}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Sentiment Analysis</CardTitle>
            <CardDescription>
              AI-powered feedback insights
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-12">
              <TrendingUp className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 dark:text-gray-400">Generate insights from feedback</p>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
