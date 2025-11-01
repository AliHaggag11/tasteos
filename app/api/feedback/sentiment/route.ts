import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { analyzeSentiment } from '@/lib/ai/gemini'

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
    
    const { searchParams } = new URL(request.url)
    const days = parseInt(searchParams.get('days') || '30')
    
    const supabase = getServiceClient()
    
    // Calculate date range
    const endDate = new Date()
    const startDate = new Date()
    startDate.setDate(endDate.getDate() - days)
    
    // Fetch feedback for analysis
    const { data: feedback, error } = await supabase
      .from('feedback')
      .select('rating, comment, category_tags')
      .eq('organization_id', org.id)
      .gte('created_at', startDate.toISOString())
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('Error fetching feedback:', error)
      return NextResponse.json({ error: 'Failed to fetch feedback' }, { status: 500 })
    }
    
    if (!feedback || feedback.length === 0) {
      return NextResponse.json({
        overallSentiment: 'neutral',
        averageRating: 0,
        sentimentByCategory: {},
        topThemes: [],
        keyInsights: [],
        happinessIndex: 0,
      })
    }
    
    // Prepare data for AI analysis
    const feedbackData = feedback.map(f => ({
      rating: f.rating,
      comment: f.comment || undefined,
      category: Array.isArray(f.category_tags) ? f.category_tags[0] : undefined,
    }))
    
    // Analyze sentiment using Gemini
    const analysis = await analyzeSentiment(feedbackData)
    
    if (analysis.error) {
      // Fallback to simple calculation
      const avgRating = feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length
      const positiveCount = feedback.filter(f => f.rating >= 4).length
      const happinessIndex = Math.round((positiveCount / feedback.length) * 100)
      
      return NextResponse.json({
        overallSentiment: avgRating >= 4 ? 'positive' : avgRating <= 2 ? 'negative' : 'neutral',
        averageRating: parseFloat(avgRating.toFixed(1)),
        sentimentByCategory: {},
        topThemes: [],
        keyInsights: [],
        happinessIndex,
      })
    }
    
    return NextResponse.json(analysis)
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

