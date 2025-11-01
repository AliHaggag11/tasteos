'use client'

import { useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Star, CheckCircle } from 'lucide-react'
import { motion } from 'framer-motion'

export default function FeedbackFormPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const orderId = searchParams.get('order_id')
  const [rating, setRating] = useState(0)
  const [hoveredRating, setHoveredRating] = useState(0)
  const [comment, setComment] = useState('')
  const [categoryTags, setCategoryTags] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const categories = ['Food Quality', 'Service', 'Ambience', 'Value', 'Speed']

  function toggleCategory(category: string) {
    if (categoryTags.includes(category)) {
      setCategoryTags(categoryTags.filter(c => c !== category))
    } else {
      setCategoryTags([...categoryTags, category])
    }
  }

  async function submitFeedback() {
    if (rating === 0) {
      alert('Please provide a rating')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_id: orderId || undefined,
          rating,
          comment: comment.trim() || undefined,
          category_tags: categoryTags.length > 0 ? categoryTags : undefined,
          visibility: 'public',
        }),
      })

      const data = await res.json()

      if (res.ok) {
        setSubmitted(true)
        setTimeout(() => {
          router.push('/')
        }, 3000)
      } else {
        alert(data.error || 'Failed to submit feedback')
      }
    } catch (error) {
      console.error('Error submitting feedback:', error)
      alert('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50 dark:from-gray-950 dark:to-gray-900 flex items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center"
        >
          <CheckCircle className="h-20 w-20 text-green-600 mx-auto mb-4" />
          <h2 className="text-3xl font-bold mb-2">Thank You!</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            Your feedback has been submitted successfully.
          </p>
          <p className="text-sm text-gray-500">
            You earned 10 loyalty points for your feedback!
          </p>
          <p className="text-sm text-gray-500 mt-4">
            Redirecting to home...
          </p>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50 dark:from-gray-950 dark:to-gray-900 py-12 px-4">
      <div className="mx-auto max-w-2xl">
        <Card className="border-none shadow-xl bg-white dark:bg-gray-900">
          <CardHeader>
            <CardTitle className="text-center text-2xl">How was your experience?</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Rating */}
            <div>
              <Label className="text-base mb-3 block">Rating *</Label>
              <div className="flex gap-2 justify-center">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoveredRating(star)}
                    onMouseLeave={() => setHoveredRating(0)}
                    className="focus:outline-none"
                  >
                    <Star
                      className={`h-10 w-10 transition-colors ${
                        star <= (hoveredRating || rating)
                          ? 'text-yellow-500 fill-yellow-500'
                          : 'text-gray-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Categories */}
            <div>
              <Label className="text-base mb-3 block">What would you like to rate? (Optional)</Label>
              <div className="flex flex-wrap gap-2">
                {categories.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => toggleCategory(category)}
                    className={`px-4 py-2 rounded-lg border transition-colors ${
                      categoryTags.includes(category)
                        ? 'bg-orange-100 dark:bg-orange-900/30 border-orange-500 text-orange-700 dark:text-orange-400'
                        : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>

            {/* Comment */}
            <div>
              <Label htmlFor="comment" className="text-base mb-3 block">
                Tell us more (Optional)
              </Label>
              <Textarea
                id="comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your thoughts..."
                rows={4}
                className="resize-none"
              />
            </div>

            {/* Submit Button */}
            <Button
              onClick={submitFeedback}
              disabled={submitting || rating === 0}
              className="w-full"
              size="lg"
            >
              {submitting ? 'Submitting...' : 'Submit Feedback'}
            </Button>

            <p className="text-xs text-center text-gray-500">
              Earn 10 loyalty points for leaving feedback!
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

