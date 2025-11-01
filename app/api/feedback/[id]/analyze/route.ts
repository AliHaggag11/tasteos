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

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const supabase = getServiceClient()
    
    // Get feedback
    const { data: feedback, error: feedbackError } = await supabase
      .from('feedback')
      .select('*')
      .eq('id', id)
      .eq('organization_id', org.id)
      .single()
    
    if (feedbackError || !feedback) {
      return NextResponse.json({ error: 'Feedback not found' }, { status: 404 })
    }
    
    // Analyze sentiment using Gemini
    const sentimentResult = await analyzeSentiment([{
      rating: feedback.rating,
      comment: feedback.comment || undefined,
      category: feedback.category_tags?.[0],
    }])
    
    if (sentimentResult.error) {
      console.error('Sentiment analysis error:', sentimentResult.error)
      return NextResponse.json({ error: 'Failed to analyze sentiment' }, { status: 500 })
    }
    
    // Update feedback with sentiment
    const sentiment = sentimentResult.overallSentiment || 
      (feedback.rating >= 4 ? 'positive' : feedback.rating <= 2 ? 'negative' : 'neutral')
    
    const { error: updateError } = await supabase
      .from('feedback')
      .update({
        sentiment,
      })
      .eq('id', id)
    
    if (updateError) {
      console.error('Error updating feedback sentiment:', updateError)
    }
    
    return NextResponse.json({
      sentiment,
      analysis: sentimentResult,
    })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

