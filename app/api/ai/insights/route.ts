import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'
import { analyzeMenuPerformance } from '@/lib/ai/gemini'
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

export async function POST(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const { period } = body // e.g., 'last_7_days', 'last_30_days'
    
    // Use service role client to bypass RLS
    const supabase = getServiceClient()
    
    // Fetch menu analytics for the period
    const { data: analytics, error: analyticsError } = await supabase
      .from('menu_analytics')
      .select(`
        *,
        menu_items (
          name_en,
          price,
          cost_price
        )
      `)
      .eq('organization_id', org.id)
      .order('date', { ascending: false })
      .limit(100)
    
    if (analyticsError) {
      console.error('Error fetching analytics:', analyticsError)
      return NextResponse.json({ 
        error: 'Failed to fetch analytics data',
        message: analyticsError.message
      }, { status: 500 })
    }
    
    if (!analytics || analytics.length === 0) {
      return NextResponse.json({ 
        error: 'No data available for analysis',
        insights: null 
      })
    }
    
    // Format data for AI analysis
    const formattedData = {
      items: analytics.map(a => ({
        name: a.menu_items?.name_en || 'Unknown',
        views: a.views || 0,
        orders: a.orders || 0,
        revenue: a.revenue || 0,
        price: a.menu_items?.price || 0,
      })),
      period,
    }
    
    // Get AI insights
    const insights = await analyzeMenuPerformance(formattedData)
    
    // Check if insights has an error
    if (insights.error) {
      return NextResponse.json({ 
        error: insights.error,
        message: insights.message || 'Failed to analyze menu performance'
      }, { status: 500 })
    }
    
    // Save insights to database
    try {
      await supabase
        .from('ai_insights')
        .insert({
          organization_id: org.id,
          insight_type: 'menu_performance',
          title: `Menu Performance - ${period}`,
          summary: insights.summary || 'Analysis complete',
          data: insights,
        })
    } catch (dbError) {
      console.error('Error saving insights to database:', dbError)
      // Don't fail the request if saving fails
    }
    
    return NextResponse.json({ insights })
  } catch (error) {
    console.error('Error generating insights:', error)
    return NextResponse.json({ 
      error: 'Failed to generate insights',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

