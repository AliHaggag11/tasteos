'use client'

import { useEffect, useState, useRef } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Star } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { createClient } from '@/lib/supabase/client'

interface Feedback {
  id: string
  rating: number
  comment: string | null
  sentiment: string | null
  created_at: string
  customers: {
    name: string | null
  } | null
}

export default function FeedbackTVPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const [orgSlug, setOrgSlug] = useState<string>('')
  const [orgName, setOrgName] = useState<string>('')
  const [featuredFeedback, setFeaturedFeedback] = useState<Feedback[]>([])
  const [publicFeedback, setPublicFeedback] = useState<Feedback[]>([])
  const [loading, setLoading] = useState(true)
  const [currentIndex, setCurrentIndex] = useState(0)

  useEffect(() => {
    async function loadParams() {
      const resolvedParams = await params
      setOrgSlug(resolvedParams.orgSlug)
      fetchFeedback(resolvedParams.orgSlug)
    }
    loadParams()
  }, [params])

  useEffect(() => {
    // Auto-rotate through feedback every 10 seconds
    const interval = setInterval(() => {
      const allFeedback = [...featuredFeedback, ...publicFeedback]
      if (allFeedback.length > 0) {
        setCurrentIndex((prev) => (prev + 1) % allFeedback.length)
      }
    }, 10000)
    return () => clearInterval(interval)
  }, [featuredFeedback, publicFeedback])

  // Set up realtime subscription for new feedback
  const channelRef = useRef<ReturnType<typeof createClient>['channel'] | null>(null)
  
  useEffect(() => {
    if (!orgSlug) return
    
    const supabase = createClient()
    let isMounted = true
    
    // Get organization ID first, then set up realtime
    async function setupRealtime() {
      try {
        const orgRes = await fetch(`/api/public/feedback/${orgSlug}`)
        const orgData = await orgRes.json()
        const organizationId = orgData.organization?.id
        
        if (!organizationId || !isMounted) return
        
        // Set up realtime subscription for new feedback
        const channel = supabase
          .channel('feedback-tv-channel')
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'feedback',
              filter: `organization_id=eq.${organizationId}`,
            },
            (payload) => {
              // Refresh feedback when new feedback is added
              if (isMounted) {
                fetchFeedback(orgSlug)
              }
            }
          )
          .subscribe()
        
        channelRef.current = channel
      } catch (error) {
        console.error('Error setting up realtime:', error)
      }
    }
    
    setupRealtime()
    
    return () => {
      isMounted = false
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current)
        channelRef.current = null
      }
    }
  }, [orgSlug])

  async function fetchFeedback(slug: string) {
    try {
      const res = await fetch(`/api/public/feedback/${slug}`)
      const data = await res.json()

      if (res.ok) {
        setOrgName(data.organization?.name || '')
        setFeaturedFeedback(data.featured || [])
        setPublicFeedback(data.public || [])
      }
    } catch (error) {
      console.error('Error fetching feedback:', error)
    } finally {
      setLoading(false)
    }
  }

  function formatDate(dateString: string) {
    const date = new Date(dateString)
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - date.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    
    if (diffDays === 0) return 'Today'
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 7) return `${diffDays} days ago`
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-900 to-red-900 flex items-center justify-center">
        <div className="text-center text-white">
          <div className="h-16 w-16 animate-spin rounded-full border-4 border-white border-t-transparent mx-auto mb-4" />
          <p className="text-xl">Loading feedback...</p>
        </div>
      </div>
    )
  }

  const allFeedback = [...featuredFeedback, ...publicFeedback.filter(f => !featuredFeedback.some(feat => feat.id === f.id))]
  const currentFeedback = allFeedback[currentIndex] || allFeedback[0]

  if (allFeedback.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-900 to-red-900 flex items-center justify-center">
        <div className="text-center text-white">
          <Star className="h-24 w-24 mx-auto mb-6 opacity-50" />
          <h1 className="text-4xl font-bold mb-4">{orgName || 'Restaurant'} Feedback</h1>
          <p className="text-xl opacity-75">No feedback yet. Be the first to share your experience!</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-900 via-red-900 to-orange-800 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold text-white mb-2">{orgName || 'Customer Feedback'}</h1>
          <p className="text-2xl text-orange-100">What our customers are saying</p>
        </div>

        {/* Main Display - Large Card */}
        <div className="mb-8">
          <AnimatePresence mode="wait">
            {currentFeedback && (
              <motion.div
                key={currentFeedback.id}
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -50 }}
                transition={{ duration: 0.5 }}
              >
                <Card className="border-none shadow-2xl bg-white/95 backdrop-blur">
                  <CardContent className="p-12">
                    <div className="flex items-start justify-between mb-6">
                      <div>
                        <h2 className="text-4xl font-bold mb-2">
                          {currentFeedback.customers?.name || 'Anonymous'}
                        </h2>
                        <p className="text-xl text-gray-600">
                          {formatDate(currentFeedback.created_at)}
                        </p>
                      </div>
                      <div className="flex text-yellow-500 text-5xl">
                        {'★'.repeat(currentFeedback.rating)}
                        {'☆'.repeat(5 - currentFeedback.rating)}
                      </div>
                    </div>
                    {currentFeedback.comment && (
                      <p className="text-3xl text-gray-800 leading-relaxed">
                        "{currentFeedback.comment}"
                      </p>
                    )}
                    {currentFeedback.sentiment && (
                      <div className="mt-6">
                        <span className={`inline-block px-4 py-2 text-xl rounded-full ${
                          currentFeedback.sentiment === 'positive' ? 'bg-green-100 text-green-800' :
                          currentFeedback.sentiment === 'negative' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {currentFeedback.sentiment.charAt(0).toUpperCase() + currentFeedback.sentiment.slice(1)}
                        </span>
                      </div>
                    )}
                    {currentFeedback.id === featuredFeedback.find(f => f.id === currentFeedback.id)?.id && (
                      <div className="mt-4">
                        <span className="inline-block px-4 py-2 text-xl rounded-full bg-orange-100 text-orange-800">
                          ⭐ Featured Review
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Grid of Recent Feedback (Smaller Cards) */}
        <div className="grid grid-cols-4 gap-6">
          {allFeedback.slice(0, 8).map((feedback, index) => (
            <motion.div
              key={feedback.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className={`border-2 ${
                feedback.id === currentFeedback?.id
                  ? 'border-orange-500 shadow-lg bg-orange-50'
                  : 'border-gray-200 bg-white'
              }`}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-3">
                    <p className="font-semibold text-lg">{feedback.customers?.name || 'Anonymous'}</p>
                    <div className="flex text-yellow-500 text-xl">
                      {'★'.repeat(feedback.rating)}
                    </div>
                  </div>
                  {feedback.comment && (
                    <p className="text-sm text-gray-700 line-clamp-2">
                      {feedback.comment}
                    </p>
                  )}
                  <p className="text-xs text-gray-500 mt-2">
                    {formatDate(feedback.created_at)}
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Footer Stats */}
        <div className="mt-8 text-center text-white/80">
          <p className="text-xl">
            Showing {currentIndex + 1} of {allFeedback.length} reviews • Auto-refreshes every 30 seconds
          </p>
        </div>
      </div>
    </div>
  )
}

