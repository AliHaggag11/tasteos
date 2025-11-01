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
    const days = parseInt(searchParams.get('days') || '7')
    const period = searchParams.get('period') || 'last_7_days'
    
    const supabase = getServiceClient()
    
    // Calculate date range
    const endDate = new Date()
    const startDate = new Date()
    startDate.setDate(endDate.getDate() - days)
    
    // Fetch analytics data
    const { data: analytics, error } = await supabase
      .from('menu_analytics')
      .select(`
        *,
        menu_items (
          id,
          name_en,
          price
        )
      `)
      .eq('organization_id', org.id)
      .gte('date', startDate.toISOString().split('T')[0])
      .lte('date', endDate.toISOString().split('T')[0])
      .order('date', { ascending: true })
    
    if (error) {
      console.error('Error fetching analytics:', error)
      return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 })
    }
    
    // Aggregate by date for chart
    const dailyData: Record<string, { date: string; views: number; orders: number; revenue: number }> = {}
    
    analytics?.forEach((item) => {
      const date = item.date
      if (!dailyData[date]) {
        dailyData[date] = { date, views: 0, orders: 0, revenue: 0 }
      }
      dailyData[date].views += item.views || 0
      dailyData[date].orders += item.orders || 0
      dailyData[date].revenue += Number(item.revenue || 0)
    })
    
    const chartData = Object.values(dailyData).sort((a, b) => 
      a.date.localeCompare(b.date)
    )
    
    // Get weekly comparison (this week vs last week)
    const thisWeekStart = new Date()
    thisWeekStart.setDate(thisWeekStart.getDate() - thisWeekStart.getDay())
    thisWeekStart.setHours(0, 0, 0, 0)
    
    const lastWeekStart = new Date(thisWeekStart)
    lastWeekStart.setDate(lastWeekStart.getDate() - 7)
    
    const lastWeekEnd = new Date(thisWeekStart)
    lastWeekEnd.setDate(lastWeekEnd.getDate() - 1)
    
    const { data: thisWeekData } = await supabase
      .from('menu_analytics')
      .select('orders, revenue')
      .eq('organization_id', org.id)
      .gte('date', thisWeekStart.toISOString().split('T')[0])
    
    const { data: lastWeekData } = await supabase
      .from('menu_analytics')
      .select('orders, revenue')
      .eq('organization_id', org.id)
      .gte('date', lastWeekStart.toISOString().split('T')[0])
      .lt('date', thisWeekStart.toISOString().split('T')[0])
    
    const thisWeekTotal = {
      orders: thisWeekData?.reduce((sum, item) => sum + (item.orders || 0), 0) || 0,
      revenue: thisWeekData?.reduce((sum, item) => sum + Number(item.revenue || 0), 0) || 0,
    }
    
    const lastWeekTotal = {
      orders: lastWeekData?.reduce((sum, item) => sum + (item.orders || 0), 0) || 0,
      revenue: lastWeekData?.reduce((sum, item) => sum + Number(item.revenue || 0), 0) || 0,
    }
    
    return NextResponse.json({
      analytics: analytics || [],
      chartData,
      weeklyComparison: {
        thisWeek: thisWeekTotal,
        lastWeek: lastWeekTotal,
        ordersChange: lastWeekTotal.orders > 0 
          ? ((thisWeekTotal.orders - lastWeekTotal.orders) / lastWeekTotal.orders * 100).toFixed(1)
          : '0',
        revenueChange: lastWeekTotal.revenue > 0
          ? ((thisWeekTotal.revenue - lastWeekTotal.revenue) / lastWeekTotal.revenue * 100).toFixed(1)
          : '0',
      },
    })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

