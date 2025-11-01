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

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const { searchParams } = new URL(request.url)
    const days = parseInt(searchParams.get('days') || '30')
    
    const supabase = getServiceClient()
    
    // Verify branch belongs to organization
    const { data: branch, error: branchError } = await supabase
      .from('branches')
      .select('id, name')
      .eq('id', id)
      .eq('organization_id', org.id)
      .single()
    
    if (branchError || !branch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 })
    }
    
    // Calculate date range
    const endDate = new Date()
    const startDate = new Date()
    startDate.setDate(endDate.getDate() - days)
    
    // Get orders for this branch
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('id, total, status, created_at')
      .eq('branch_id', id)
      .gte('created_at', startDate.toISOString())
      .lte('created_at', endDate.toISOString())
      .order('created_at', { ascending: false })
    
    if (ordersError) {
      console.error('Error fetching orders:', ordersError)
      return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 })
    }
    
    // Calculate metrics
    const totalOrders = orders?.length || 0
    const completedOrders = orders?.filter(o => o.status === 'completed').length || 0
    const totalRevenue = orders
      ?.filter(o => o.status === 'completed')
      .reduce((sum, o) => sum + Number(o.total || 0), 0) || 0
    const averageOrderValue = completedOrders > 0 ? totalRevenue / completedOrders : 0
    
    // Group by date for chart
    const dailyData: Record<string, { date: string; orders: number; revenue: number }> = {}
    
    orders?.forEach((order) => {
      if (order.status === 'completed') {
        const date = order.created_at.split('T')[0]
        if (!dailyData[date]) {
          dailyData[date] = { date, orders: 0, revenue: 0 }
        }
        dailyData[date].orders += 1
        dailyData[date].revenue += Number(order.total || 0)
      }
    })
    
    const chartData = Object.values(dailyData).sort((a, b) => 
      a.date.localeCompare(b.date)
    )
    
    // Calculate previous period for comparison
    const prevStartDate = new Date(startDate)
    prevStartDate.setDate(prevStartDate.getDate() - days)
    
    const { data: prevOrders } = await supabase
      .from('orders')
      .select('total, status, created_at')
      .eq('branch_id', id)
      .gte('created_at', prevStartDate.toISOString())
      .lt('created_at', startDate.toISOString())
    
    const prevCompletedOrders = prevOrders?.filter(o => o.status === 'completed').length || 0
    const prevRevenue = prevOrders
      ?.filter(o => o.status === 'completed')
      .reduce((sum, o) => sum + Number(o.total || 0), 0) || 0
    
    const ordersChange = prevCompletedOrders > 0
      ? ((completedOrders - prevCompletedOrders) / prevCompletedOrders * 100).toFixed(1)
      : '0'
    
    const revenueChange = prevRevenue > 0
      ? ((totalRevenue - prevRevenue) / prevRevenue * 100).toFixed(1)
      : '0'
    
    return NextResponse.json({
      branch: {
        id: branch.id,
        name: branch.name,
      },
      metrics: {
        totalOrders,
        completedOrders,
        totalRevenue,
        averageOrderValue,
        ordersChange: parseFloat(ordersChange),
        revenueChange: parseFloat(revenueChange),
      },
      chartData,
    })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

