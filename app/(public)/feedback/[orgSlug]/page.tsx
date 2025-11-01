import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { Star, Tv } from 'lucide-react'
import Link from 'next/link'

function getServiceClient() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set')
  }
  return createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
}

async function getOrganizationBySlug(slug: string) {
  const supabase = getServiceClient()
  const { data } = await supabase
    .from('organizations')
    .select('id, name, subdomain')
    .eq('subdomain', slug)
    .single()
  return data
}

async function getPublicFeedback(organizationId: string) {
  const supabase = getServiceClient()
  const { data } = await supabase
    .from('feedback')
    .select(`
      *,
      customers (
        name,
        phone
      )
    `)
    .eq('organization_id', organizationId)
    .eq('visibility', 'public')
    .eq('is_featured', false)
    .order('created_at', { ascending: false })
    .limit(20)
  
  return data || []
}

async function getFeaturedFeedback(organizationId: string) {
  const supabase = getServiceClient()
  const { data } = await supabase
    .from('feedback')
    .select(`
      *,
      customers (
        name,
        phone
      )
    `)
    .eq('organization_id', organizationId)
    .eq('visibility', 'public')
    .eq('is_featured', true)
    .order('created_at', { ascending: false })
    .limit(6)
  
  return data || []
}

export default async function FeedbackWallPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params
  const org = await getOrganizationBySlug(orgSlug)
  
  if (!org) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Organization not found</h1>
          <p className="text-gray-600 dark:text-gray-400">The feedback page you're looking for doesn't exist.</p>
        </div>
      </div>
    )
  }
  
  const [publicFeedback, featuredFeedback] = await Promise.all([
    getPublicFeedback(org.id),
    getFeaturedFeedback(org.id),
  ])
  
  const allFeedback = [...featuredFeedback, ...publicFeedback.filter(f => !featuredFeedback.some(feat => feat.id === f.id))]
  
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
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50 dark:from-gray-950 dark:to-gray-900 py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 text-center">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
            Customer Feedback
          </h1>
          <p className="mt-4 text-lg text-gray-600 dark:text-gray-400">
            What our customers are saying about {org.name}
          </p>
          <div className="mt-6">
            <Link href={`/feedback/${orgSlug}/tv`}>
              <Button className="bg-orange-600 hover:bg-orange-700 text-white">
                <Tv className="h-4 w-4 mr-2" />
                TV Display Mode
              </Button>
            </Link>
          </div>
        </div>

        {featuredFeedback.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold mb-4 text-center">Featured Reviews</h2>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredFeedback.map((feedback) => (
                <Card key={feedback.id} className="border-none shadow-lg bg-white dark:bg-gray-900 border-2 border-orange-200 dark:border-orange-900">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <p className="font-semibold">{feedback.customers?.name || 'Anonymous'}</p>
                      <div className="flex text-yellow-500">
                        {'★'.repeat(feedback.rating)}
                        {'☆'.repeat(5 - feedback.rating)}
                      </div>
                    </div>
                    <p className="text-sm text-gray-500">{formatDate(feedback.created_at)}</p>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-700 dark:text-gray-300">{feedback.comment || 'No comment provided.'}</p>
                    {feedback.sentiment && (
                      <span className={`inline-block mt-2 px-2 py-1 text-xs rounded-full ${
                        feedback.sentiment === 'positive' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' :
                        feedback.sentiment === 'negative' ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400' :
                        'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-400'
                      }`}>
                        {feedback.sentiment}
                      </span>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {allFeedback.length === 0 ? (
            <div className="col-span-full text-center py-12">
              <Star className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 dark:text-gray-400">No feedback yet. Be the first to share your experience!</p>
            </div>
          ) : (
            allFeedback.map((feedback) => (
              <Card key={feedback.id} className="border-none shadow-lg bg-white dark:bg-gray-900">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <p className="font-semibold">{feedback.customers?.name || 'Anonymous'}</p>
                    <div className="flex text-yellow-500">
                      {'★'.repeat(feedback.rating)}
                      {'☆'.repeat(5 - feedback.rating)}
                    </div>
                  </div>
                  <p className="text-sm text-gray-500">{formatDate(feedback.created_at)}</p>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700 dark:text-gray-300">{feedback.comment || 'No comment provided.'}</p>
                  {feedback.sentiment && (
                    <span className={`inline-block mt-2 px-2 py-1 text-xs rounded-full ${
                      feedback.sentiment === 'positive' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' :
                      feedback.sentiment === 'negative' ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400' :
                      'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-400'
                    }`}>
                      {feedback.sentiment}
                    </span>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <div className="mt-12 text-center">
          <p className="text-gray-600 dark:text-gray-400">
            Share your experience with us
          </p>
        </div>
      </div>
    </div>
  )
}
