'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import Link from 'next/link'
import { TrendingUp, TrendingDown, DollarSign, AlertCircle, BarChart3 } from 'lucide-react'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

export default function InsightsPage() {
  const [loading, setLoading] = useState(false)
  const [insights, setInsights] = useState<any>(null)
  const [analyticsData, setAnalyticsData] = useState<any>(null)
  const [loadingData, setLoadingData] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchAnalyticsData()
  }, [])

  async function fetchAnalyticsData() {
    setLoadingData(true)
    try {
      const res = await fetch('/api/analytics/data?days=7')
      const data = await res.json()
      setAnalyticsData(data)
    } catch (error) {
      console.error('Error fetching analytics:', error)
    } finally {
      setLoadingData(false)
    }
  }

  async function generateInsights() {
    setLoading(true)
    setError(null)
    setInsights(null)
    
    try {
      const response = await fetch('/api/ai/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ period: 'last_7_days' }),
      })

      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || data.message || 'Failed to generate insights')
      }
      
      if (data.error) {
        setError(data.error)
        return
      }
      
      if (!data.insights) {
        setError('No insights returned from the API')
        return
      }
      
      setInsights(data.insights)
    } catch (err: any) {
      console.error('Error generating insights:', err)
      setError(err.message || 'Failed to generate insights. Please try again.')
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
          <div>
            <h1 className="text-3xl font-bold">AI Menu Insights</h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              Analyze your menu performance with AI
            </p>
          </div>
          <Button onClick={generateInsights} disabled={loading}>
            {loading ? 'Analyzing...' : 'Generate Insights'}
          </Button>
        </div>

        {/* Weekly Comparison Stats */}
        {analyticsData?.weeklyComparison && (
          <div className="grid gap-6 md:grid-cols-2 mb-6">
            <Card>
              <CardHeader>
                <CardTitle>Orders This Week</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{analyticsData.weeklyComparison.thisWeek.orders}</p>
                <p className={`text-sm mt-2 ${parseFloat(analyticsData.weeklyComparison.ordersChange) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {parseFloat(analyticsData.weeklyComparison.ordersChange) >= 0 ? '↑' : '↓'} {Math.abs(parseFloat(analyticsData.weeklyComparison.ordersChange))}% vs last week
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Revenue This Week</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{analyticsData.weeklyComparison.thisWeek.revenue.toFixed(2)} EGP</p>
                <p className={`text-sm mt-2 ${parseFloat(analyticsData.weeklyComparison.revenueChange) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {parseFloat(analyticsData.weeklyComparison.revenueChange) >= 0 ? '↑' : '↓'} {Math.abs(parseFloat(analyticsData.weeklyComparison.revenueChange))}% vs last week
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Charts */}
        {analyticsData?.chartData && analyticsData.chartData.length > 0 && (
          <div className="grid gap-6 md:grid-cols-2 mb-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-orange-600" />
                  Orders Over Time
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={analyticsData.chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="orders" fill="#f97316" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5 text-green-600" />
                  Revenue Over Time
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={analyticsData.chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="revenue" stroke="#22c55e" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        )}

        {insights && (
          <div className="space-y-6">
            {insights.summary && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-orange-600" />
                    Overall Summary
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700 dark:text-gray-300">{insights.summary}</p>
                </CardContent>
              </Card>
            )}

            {insights.bestSelling && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-green-600" />
                    Best Selling Item
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">{insights.bestSelling.item}</p>
                  <p className="mt-2 text-gray-600 dark:text-gray-400">
                    {insights.bestSelling.reason}
                  </p>
                </CardContent>
              </Card>
            )}

            {insights.underperforming && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingDown className="h-5 w-5 text-red-600" />
                    Needs Attention
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">{insights.underperforming.item}</p>
                  <p className="mt-2 text-gray-600 dark:text-gray-400">
                    {insights.underperforming.reason}
                  </p>
                  {insights.underperforming.suggestion && (
                    <div className="mt-4 rounded-lg bg-blue-50 p-4 dark:bg-blue-900/20">
                      <p className="flex items-center gap-2 font-medium text-blue-800 dark:text-blue-200">
                        <AlertCircle className="h-4 w-4" />
                        Suggestion
                      </p>
                      <p className="mt-2 text-sm text-blue-700 dark:text-blue-300">
                        {insights.underperforming.suggestion}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {insights.pricingSuggestions && insights.pricingSuggestions.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-orange-600" />
                    Pricing Suggestions
                  </CardTitle>
                  <CardDescription>
                    AI-recommended price adjustments
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {insights.pricingSuggestions.map((suggestion: any, index: number) => (
                      <div key={index} className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-semibold">{suggestion.item}</p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {suggestion.reason}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-gray-500 line-through">
                              {suggestion.currentPrice} EGP
                            </p>
                            <p className="text-xl font-bold text-orange-600">
                              {suggestion.suggestedPrice} EGP
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {error && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <AlertCircle className="mb-4 h-12 w-12 text-red-600" />
              <p className="text-xl font-semibold text-red-600 dark:text-red-400 mb-2">
                Error
              </p>
              <p className="text-gray-600 dark:text-gray-400 text-center mb-4">
                {error}
              </p>
              {error.includes('No data available') && (
                <p className="text-sm text-gray-500 dark:text-gray-500 text-center">
                  Try viewing some menu items or placing orders to generate analytics data.
                </p>
              )}
              <Button onClick={generateInsights} variant="outline" className="mt-4">
                Try Again
              </Button>
            </CardContent>
          </Card>
        )}

        {!insights && !loading && !error && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-24">
              <TrendingUp className="mb-4 h-16 w-16 text-gray-400" />
              <p className="text-xl text-gray-600 dark:text-gray-400">
                Generate insights to analyze your menu performance
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-500 mt-2">
                Click the button above to start analyzing
              </p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}

