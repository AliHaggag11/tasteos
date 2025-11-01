import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'
import { createClient as createServiceClient } from '@supabase/supabase-js'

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

export async function GET(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const supabase = getServiceClient()
    
    // Calculate date range for this month
    const now = new Date()
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    
    // Fetch all feedback
    const { data: allFeedback, error: allError } = await supabase
      .from('feedback')
      .select('rating, created_at')
      .eq('organization_id', org.id)
    
    if (allError) {
      console.error('Error fetching all feedback:', allError)
      return NextResponse.json({ error: 'Failed to fetch feedback' }, { status: 500 })
    }
    
    // Fetch this month's feedback
    const { data: monthlyFeedback, error: monthlyError } = await supabase
      .from('feedback')
      .select('rating', { count: 'exact' })
      .eq('organization_id', org.id)
      .gte('created_at', firstDayOfMonth.toISOString())
    
    if (monthlyError) {
      console.error('Error fetching monthly feedback:', monthlyError)
      return NextResponse.json({ error: 'Failed to fetch monthly feedback' }, { status: 500 })
    }
    
    // Calculate stats
    const totalFeedback = allFeedback?.length || 0
    const monthlyCount = monthlyFeedback?.length || 0
    
    // Calculate average rating
    let averageRating = 0.0
    if (totalFeedback > 0) {
      const sum = allFeedback?.reduce((acc, item) => acc + (item.rating || 0), 0) || 0
      averageRating = sum / totalFeedback
    }
    
    // Calculate happiness index (percentage of 4+ star ratings)
    let happinessIndex = 0
    if (totalFeedback > 0) {
      const positiveRatings = allFeedback?.filter(item => (item.rating || 0) >= 4).length || 0
      happinessIndex = Math.round((positiveRatings / totalFeedback) * 100)
    }
    
    return NextResponse.json({
      stats: {
        averageRating: parseFloat(averageRating.toFixed(1)),
        totalReviews: monthlyCount,
        happinessIndex,
        totalFeedback,
      }
    })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

