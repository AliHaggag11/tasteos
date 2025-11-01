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
    
    const { searchParams } = new URL(request.url)
    const days = parseInt(searchParams.get('days') || '30')
    const groupBy = searchParams.get('group_by') || 'day' // 'day', 'week', 'month'
    
    const supabase = getServiceClient()
    
    // Calculate date range
    const endDate = new Date()
    const startDate = new Date()
    startDate.setDate(endDate.getDate() - days)
    
    // Fetch feedback
    const { data: feedback, error } = await supabase
      .from('feedback')
      .select('rating, sentiment, created_at')
      .eq('organization_id', org.id)
      .gte('created_at', startDate.toISOString())
      .order('created_at', { ascending: true })
    
    if (error) {
      console.error('Error fetching feedback:', error)
      return NextResponse.json({ error: 'Failed to fetch feedback' }, { status: 500 })
    }
    
    if (!feedback || feedback.length === 0) {
      return NextResponse.json({ trends: [] })
    }
    
    // Group feedback by time period
    const groupedData = new Map<string, {
      date: string
      positive: number
      neutral: number
      negative: number
      total: number
      avgRating: number
      count: number
    }>()
    
    feedback.forEach((item) => {
      const date = new Date(item.created_at)
      let key: string
      
      if (groupBy === 'week') {
        const weekStart = new Date(date)
        weekStart.setDate(date.getDate() - date.getDay()) // Start of week (Sunday)
        key = weekStart.toISOString().split('T')[0]
      } else if (groupBy === 'month') {
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      } else {
        // day
        key = date.toISOString().split('T')[0]
      }
      
      if (!groupedData.has(key)) {
        groupedData.set(key, {
          date: key,
          positive: 0,
          neutral: 0,
          negative: 0,
          total: 0,
          avgRating: 0,
          count: 0,
        })
      }
      
      const data = groupedData.get(key)!
      data.count++
      data.total += item.rating
      data.avgRating = data.total / data.count
      
      const sentiment = item.sentiment || (item.rating >= 4 ? 'positive' : item.rating <= 2 ? 'negative' : 'neutral')
      
      if (sentiment === 'positive') data.positive++
      else if (sentiment === 'negative') data.negative++
      else data.neutral++
    })
    
    // Convert to array and format dates
    const trends = Array.from(groupedData.values())
      .map(item => ({
        ...item,
        date: formatDateLabel(item.date, groupBy),
        happinessIndex: item.count > 0 ? Math.round((item.positive / item.count) * 100) : 0,
      }))
      .sort((a, b) => a.date.localeCompare(b.date))
    
    return NextResponse.json({ trends })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

function formatDateLabel(dateStr: string, groupBy: string): string {
  const date = new Date(dateStr)
  
  if (groupBy === 'month') {
    return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
  } else if (groupBy === 'week') {
    const weekEnd = new Date(date)
    weekEnd.setDate(date.getDate() + 6)
    return `${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
  } else {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }
}

