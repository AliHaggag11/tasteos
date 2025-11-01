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
    
    const supabase = getServiceClient()
    
    // Get all active branches
    const { data: branches, error: branchesError } = await supabase
      .from('branches')
      .select('id, name')
      .eq('organization_id', org.id)
      .eq('is_active', true)
      .order('name')
    
    if (branchesError) {
      console.error('Error fetching branches:', branchesError)
      return NextResponse.json({ error: 'Failed to fetch branches' }, { status: 500 })
    }
    
    // Calculate date range
    const endDate = new Date()
    const startDate = new Date()
    startDate.setDate(endDate.getDate() - days)
    
    // Get orders for all branches
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('id, branch_id, total, status, created_at')
      .eq('organization_id', org.id)
      .gte('created_at', startDate.toISOString())
      .lte('created_at', endDate.toISOString())
    
    if (ordersError) {
      console.error('Error fetching orders:', ordersError)
      return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 })
    }
    
    // Calculate metrics per branch
    const branchMetrics = branches?.map((branch) => {
      const branchOrders = orders?.filter(o => o.branch_id === branch.id) || []
      const completedOrders = branchOrders.filter(o => o.status === 'completed')
      const totalRevenue = completedOrders.reduce((sum, o) => sum + Number(o.total || 0), 0)
      const averageOrderValue = completedOrders.length > 0 ? totalRevenue / completedOrders.length : 0
      
      return {
        branch: {
          id: branch.id,
          name: branch.name,
        },
        metrics: {
          totalOrders: branchOrders.length,
          completedOrders: completedOrders.length,
          totalRevenue,
          averageOrderValue,
        },
      }
    }) || []
    
    // Create comparison chart data (revenue by branch)
    const comparisonData = branchMetrics.map((bm) => ({
      branch: bm.branch.name,
      revenue: bm.metrics.totalRevenue,
      orders: bm.metrics.completedOrders,
    }))
    
    // Create time series chart data (all branches combined)
    const dailyData: Record<string, { date: string; revenue: number; orders: number }> = {}
    
    orders?.forEach((order) => {
      if (order.status === 'completed') {
        const date = order.created_at.split('T')[0]
        if (!dailyData[date]) {
          dailyData[date] = { date, revenue: 0, orders: 0 }
        }
        dailyData[date].revenue += Number(order.total || 0)
        dailyData[date].orders += 1
      }
    })
    
    const chartData = Object.values(dailyData).sort((a, b) => 
      a.date.localeCompare(b.date)
    )
    
    // Calculate totals
    const totalRevenue = branchMetrics.reduce((sum, bm) => sum + bm.metrics.totalRevenue, 0)
    const totalOrders = branchMetrics.reduce((sum, bm) => sum + bm.metrics.completedOrders, 0)
    
    return NextResponse.json({
      branches: branchMetrics,
      comparisonData,
      chartData,
      totals: {
        totalRevenue,
        totalOrders,
        averageOrderValue: totalOrders > 0 ? totalRevenue / totalOrders : 0,
      },
    })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

