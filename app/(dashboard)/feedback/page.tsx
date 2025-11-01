'use client'

import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { 
  MessageSquare, 
  TrendingUp, 
  Star, 
  Filter,
  Pin,
  Reply,
  Sparkles,
  Calendar,
  X,
  Tv
} from 'lucide-react'
import { motion } from 'framer-motion'
import { PieChart, Pie, BarChart, Bar, LineChart, Line, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

interface Feedback {
  id: string
  rating: number
  comment: string | null
  visibility: string
  sentiment: string | null
  category_tags: string[] | null
  is_featured: boolean
  admin_reply: string | null
  created_at: string
  customers: {
    name: string | null
    phone: string | null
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
    totalFeedback: 0,
  })
  const [allFeedback, setAllFeedback] = useState<Feedback[]>([])
  const [sentimentAnalysis, setSentimentAnalysis] = useState<any>(null)
  const [trendsData, setTrendsData] = useState<any[]>([])
  const [trendsLoading, setTrendsLoading] = useState(false)
  const [trendsDays, setTrendsDays] = useState(30)
  const [trendsGroupBy, setTrendsGroupBy] = useState<'day' | 'week' | 'month'>('day')
  const [loading, setLoading] = useState(true)
  const [generatingInsights, setGeneratingInsights] = useState(false)
  const [activeTab, setActiveTab] = useState<'all' | 'featured' | 'sentiment'>('all')
  const [filters, setFilters] = useState({
    rating: '',
    sentiment: '',
    dateFrom: '',
    dateTo: '',
  })
  const [replyingTo, setReplyingTo] = useState<string | null>(null)
  const [replyText, setReplyText] = useState('')
  const [orgSlug, setOrgSlug] = useState<string | null>(null)

  useEffect(() => {
    fetchData()
    fetchTrends()
    fetchOrgSlug()
  }, [])

  useEffect(() => {
    fetchTrends()
  }, [trendsDays, trendsGroupBy])

  async function fetchOrgSlug() {
    try {
      const res = await fetch('/api/organizations/current')
      const data = await res.json()
      if (res.ok && data.organization?.subdomain) {
        setOrgSlug(data.organization.subdomain)
      }
    } catch (error) {
      console.error('Error fetching org slug:', error)
    }
  }

  useEffect(() => {
    fetchTrends()
  }, [trendsDays, trendsGroupBy])

  // Use useMemo for filtered feedback to prevent unnecessary re-renders
  const filteredFeedbackMemo = useMemo(() => {
    let filtered = [...allFeedback]

    if (filters.rating) {
      filtered = filtered.filter(f => f.rating === parseInt(filters.rating))
    }

    if (filters.sentiment) {
      filtered = filtered.filter(f => f.sentiment === filters.sentiment)
    }

    if (filters.dateFrom) {
      filtered = filtered.filter(f => new Date(f.created_at) >= new Date(filters.dateFrom))
    }

    if (filters.dateTo) {
      filtered = filtered.filter(f => new Date(f.created_at) <= new Date(filters.dateTo))
    }

    if (activeTab === 'featured') {
      filtered = filtered.filter(f => f.is_featured)
    }

    return filtered
  }, [allFeedback, filters.rating, filters.sentiment, filters.dateFrom, filters.dateTo, activeTab])

  // Use the memoized filtered feedback directly
  const filteredFeedback = filteredFeedbackMemo

  // Memoize chart data to prevent recalculation on every render
  const ratingDistribution = useMemo(() => {
    return [1, 2, 3, 4, 5].map(rating => ({
      rating: `${rating}★`,
      count: filteredFeedback.filter(f => f.rating === rating).length,
    }))
  }, [filteredFeedback])

  const sentimentDistribution = useMemo(() => {
    return [
      { name: 'Positive', value: filteredFeedback.filter(f => f.sentiment === 'positive').length, color: '#22c55e' },
      { name: 'Neutral', value: filteredFeedback.filter(f => f.sentiment === 'neutral').length, color: '#f59e0b' },
      { name: 'Negative', value: filteredFeedback.filter(f => f.sentiment === 'negative').length, color: '#ef4444' },
    ].filter(item => item.value > 0)
  }, [filteredFeedback])

  async function fetchData() {
    setLoading(true)
    try {
      const [statsRes, feedbackRes] = await Promise.all([
        fetch('/api/feedback/stats'),
        fetch('/api/feedback'),
      ])
      
      const statsData = await statsRes.json()
      const feedbackData = await feedbackRes.json()
      
      setStats(statsData.stats || { averageRating: 0, totalReviews: 0, happinessIndex: 0, totalFeedback: 0 })
      setAllFeedback(feedbackData.feedback || [])
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  async function fetchTrends() {
    setTrendsLoading(true)
    try {
      const res = await fetch(`/api/feedback/trends?days=${trendsDays}&group_by=${trendsGroupBy}`)
      const data = await res.json()

      if (res.ok) {
        setTrendsData(data.trends || [])
      }
    } catch (error) {
      console.error('Error fetching trends:', error)
    } finally {
      setTrendsLoading(false)
    }
  }

  async function generateSentimentInsights() {
    setGeneratingInsights(true)
    try {
      const res = await fetch('/api/feedback/sentiment?days=30')
      const data = await res.json()

      if (res.ok) {
        setSentimentAnalysis(data)
      }
    } catch (error) {
      console.error('Error generating insights:', error)
    } finally {
      setGeneratingInsights(false)
    }
  }

  async function toggleFeatured(id: string, currentStatus: boolean) {
    try {
      const res = await fetch(`/api/feedback/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_featured: !currentStatus }),
      })

      if (res.ok) {
        fetchData()
      }
    } catch (error) {
      console.error('Error toggling featured:', error)
    }
  }

  async function submitReply(id: string) {
    if (!replyText.trim()) return

    try {
      const res = await fetch(`/api/feedback/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ admin_reply: replyText }),
      })

      if (res.ok) {
        setReplyingTo(null)
        setReplyText('')
        fetchData()
      }
    } catch (error) {
      console.error('Error submitting reply:', error)
    }
  }

  const COLORS = ['#22c55e', '#f59e0b', '#ef4444']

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
            <h1 className="text-3xl font-bold">Customer Feedback</h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              Monitor reviews and analyze sentiment
            </p>
          </div>
          {orgSlug && (
            <Link href={`/feedback/${orgSlug}/tv`} target="_blank">
              <Button variant="outline" className="gap-2">
                <Tv className="h-4 w-4" />
                TV Display Mode
              </Button>
            </Link>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-4 mb-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Average Rating</CardTitle>
                <Star className="h-4 w-4 text-yellow-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.averageRating.toFixed(1)}</div>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Out of 5.0</p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Reviews</CardTitle>
                <MessageSquare className="h-4 w-4 text-orange-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalFeedback}</div>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">All time</p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">This Month</CardTitle>
                <Calendar className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalReviews}</div>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">New reviews</p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Happiness Index</CardTitle>
                <TrendingUp className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.happinessIndex}%</div>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Customer satisfaction</p>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Tabs */}
        <div className="mb-6 border-b border-gray-200 dark:border-gray-800">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('all')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'all'
                  ? 'border-orange-500 text-orange-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              All Feedback ({filteredFeedback.length})
            </button>
            <button
              onClick={() => setActiveTab('featured')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'featured'
                  ? 'border-orange-500 text-orange-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Featured ({filteredFeedback.filter(f => f.is_featured).length})
            </button>
            <button
              onClick={() => setActiveTab('sentiment')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'sentiment'
                  ? 'border-orange-500 text-orange-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Sentiment Analysis
            </button>
          </nav>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="rating">Rating</Label>
                <select
                  id="rating"
                  value={filters.rating}
                  onChange={(e) => setFilters({ ...filters, rating: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-900"
                >
                  <option value="">All Ratings</option>
                  <option value="5">5 Stars</option>
                  <option value="4">4 Stars</option>
                  <option value="3">3 Stars</option>
                  <option value="2">2 Stars</option>
                  <option value="1">1 Star</option>
                </select>
              </div>
              <div>
                <Label htmlFor="sentiment">Sentiment</Label>
                <select
                  id="sentiment"
                  value={filters.sentiment}
                  onChange={(e) => setFilters({ ...filters, sentiment: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-900"
                >
                  <option value="">All Sentiments</option>
                  <option value="positive">Positive</option>
                  <option value="neutral">Neutral</option>
                  <option value="negative">Negative</option>
                </select>
              </div>
              <div>
                <Label htmlFor="dateFrom">From Date</Label>
                <Input
                  id="dateFrom"
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="dateTo">To Date</Label>
                <Input
                  id="dateTo"
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
                />
              </div>
            </div>
            {(filters.rating || filters.sentiment || filters.dateFrom || filters.dateTo) && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setFilters({ rating: '', sentiment: '', dateFrom: '', dateTo: '' })}
                className="mt-4"
              >
                <X className="h-4 w-4 mr-2" />
                Clear Filters
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Content based on active tab */}
        {activeTab === 'sentiment' && (
          <div className="grid gap-6 md:grid-cols-2 mb-6">
            <Card>
              <CardHeader>
                <CardTitle>Rating Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={ratingDistribution}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="rating" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="#f97316" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Sentiment Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                {sentimentDistribution.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={sentimentDistribution}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {sentimentDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-[300px] text-gray-500">
                    No sentiment data available
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>Trends Over Time</CardTitle>
                <CardDescription>
                  Sentiment and rating trends analysis
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4 mb-4">
                  <div className="flex-1">
                    <Label htmlFor="trendsDays">Period</Label>
                    <select
                      id="trendsDays"
                      value={trendsDays}
                      onChange={(e) => setTrendsDays(parseInt(e.target.value))}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-900"
                    >
                      <option value="7">Last 7 days</option>
                      <option value="30">Last 30 days</option>
                      <option value="90">Last 90 days</option>
                      <option value="180">Last 6 months</option>
                      <option value="365">Last year</option>
                    </select>
                  </div>
                  <div className="flex-1">
                    <Label htmlFor="trendsGroupBy">Group By</Label>
                    <select
                      id="trendsGroupBy"
                      value={trendsGroupBy}
                      onChange={(e) => setTrendsGroupBy(e.target.value as 'day' | 'week' | 'month')}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-900"
                    >
                      <option value="day">Day</option>
                      <option value="week">Week</option>
                      <option value="month">Month</option>
                    </select>
                  </div>
                </div>
                {trendsLoading ? (
                  <div className="flex items-center justify-center h-[300px]">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-600 border-t-transparent" />
                  </div>
                ) : trendsData.length === 0 ? (
                  <div className="flex items-center justify-center h-[300px] text-gray-500">
                    No trends data available
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={trendsData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" angle={-45} textAnchor="end" height={80} />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="positive" stroke="#22c55e" strokeWidth={2} name="Positive" />
                      <Line type="monotone" dataKey="neutral" stroke="#f59e0b" strokeWidth={2} name="Neutral" />
                      <Line type="monotone" dataKey="negative" stroke="#ef4444" strokeWidth={2} name="Negative" />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card className="md:col-span-2">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>AI Insights</CardTitle>
                  <Button onClick={generateSentimentInsights} disabled={generatingInsights}>
                    <Sparkles className="h-4 w-4 mr-2" />
                    {generatingInsights ? 'Generating...' : 'Generate Insights'}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {sentimentAnalysis ? (
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-semibold mb-2">Overall Sentiment</h3>
                      <p className="text-lg capitalize">{sentimentAnalysis.overallSentiment}</p>
                    </div>
                    {sentimentAnalysis.keyInsights && sentimentAnalysis.keyInsights.length > 0 && (
                      <div>
                        <h3 className="font-semibold mb-2">Key Insights</h3>
                        <ul className="list-disc list-inside space-y-1">
                          {sentimentAnalysis.keyInsights.map((insight: string, i: number) => (
                            <li key={i} className="text-gray-700 dark:text-gray-300">{insight}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Sparkles className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600 dark:text-gray-400">Click "Generate Insights" to analyze feedback sentiment</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Feedback List */}
        {(activeTab === 'all' || activeTab === 'featured') && (
          <Card>
            <CardHeader>
              <CardTitle>{activeTab === 'featured' ? 'Featured Reviews' : 'All Feedback'}</CardTitle>
              <CardDescription>
                {filteredFeedback.length} review{filteredFeedback.length !== 1 ? 's' : ''}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-12">
                  <div className="h-12 w-12 animate-spin rounded-full border-4 border-orange-600 border-t-transparent mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-400">Loading feedback...</p>
                </div>
              ) : filteredFeedback.length === 0 ? (
                <div className="text-center py-12">
                  <MessageSquare className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-400">No feedback found</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredFeedback.map((feedback) => (
                    <motion.div
                      key={feedback.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="border border-gray-200 dark:border-gray-800 rounded-lg p-4"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-semibold">{feedback.customers?.name || 'Anonymous'}</p>
                            {feedback.is_featured && (
                              <span className="px-2 py-0.5 text-xs rounded-full bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400">
                                Featured
                              </span>
                            )}
                            {feedback.sentiment && (
                              <span className={`px-2 py-0.5 text-xs rounded-full ${
                                feedback.sentiment === 'positive' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' :
                                feedback.sentiment === 'negative' ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400' :
                                'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-400'
                              }`}>
                                {feedback.sentiment}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {new Date(feedback.created_at).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex text-yellow-500">
                            {'★'.repeat(feedback.rating)}
                            {'☆'.repeat(5 - feedback.rating)}
                          </div>
                        </div>
                      </div>
                      {feedback.comment && (
                        <p className="text-gray-700 dark:text-gray-300 mb-3">{feedback.comment}</p>
                      )}
                      {feedback.orders && (
                        <p className="text-sm text-gray-500 mb-3">
                          Order: {feedback.orders.order_number}
                        </p>
                      )}
                      {feedback.admin_reply && (
                        <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                          <p className="text-sm font-semibold mb-1">Admin Reply:</p>
                          <p className="text-gray-700 dark:text-gray-300">{feedback.admin_reply}</p>
                        </div>
                      )}
                      {replyingTo === feedback.id ? (
                        <div className="mt-3 space-y-2">
                          <textarea
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="Write a reply..."
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-900"
                            rows={3}
                          />
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => submitReply(feedback.id)}>
                              Send Reply
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => {
                              setReplyingTo(null)
                              setReplyText('')
                            }}>
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex gap-2 mt-3">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => toggleFeatured(feedback.id, feedback.is_featured)}
                          >
                            <Pin className={`h-4 w-4 ${feedback.is_featured ? 'text-orange-600' : ''}`} />
                          </Button>
                          {!feedback.admin_reply && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setReplyingTo(feedback.id)
                                setReplyText('')
                              }}
                            >
                              <Reply className="h-4 w-4" />
                              Reply
                            </Button>
                          )}
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}
