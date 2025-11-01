import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { z } from 'zod'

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

const campaignSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  target_segment: z.enum(['inactive', 'high_spenders', 'birthday', 'all']),
  discount_code: z.string().optional(),
  discount_percentage: z.number().min(0).max(100).optional(),
  valid_from: z.string(),
  valid_until: z.string(),
  message_template: z.string().optional(),
  channel: z.enum(['whatsapp', 'sms', 'email']).optional(),
  scheduled_at: z.string().optional(),
  is_active: z.boolean().optional(),
})

export async function GET(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const { searchParams } = new URL(request.url)
    const includeInactive = searchParams.get('include_inactive') === 'true'
    
    const supabase = getServiceClient()
    
    let query = supabase
      .from('campaigns')
      .select(`
        *,
        campaign_targets (
          id,
          customer_id,
          sent_at,
          opened_at,
          clicked_at,
          converted_at
        )
      `)
      .eq('organization_id', org.id)
    
    if (!includeInactive) {
      query = query.eq('is_active', true)
    }
    
    const { data: campaigns, error } = await query.order('created_at', { ascending: false })
    
    if (error) {
      console.error('Error fetching campaigns:', error)
      return NextResponse.json({ error: 'Failed to fetch campaigns' }, { status: 500 })
    }
    
    // Calculate metrics for each campaign including ROI
    const campaignsWithMetrics = await Promise.all(
      (campaigns || []).map(async (campaign) => {
        const targets = campaign.campaign_targets || []
        const sent = targets.filter(t => t.sent_at).length
        const opened = targets.filter(t => t.opened_at).length
        const clicked = targets.filter(t => t.clicked_at).length
        const converted = targets.filter(t => t.converted_at).length
        
        // Calculate revenue from converted customers
        let revenue = 0
        if (converted > 0) {
          const convertedTargets = targets.filter(t => t.converted_at)
          const customerIds = convertedTargets.map(t => t.customer_id)
          
          const { data: orders } = await supabase
            .from('orders')
            .select('total')
            .eq('organization_id', org.id)
            .in('customer_id', customerIds)
            .gte('created_at', campaign.valid_from)
            .lte('created_at', campaign.valid_until)
            .eq('status', 'completed')
          
          revenue = orders?.reduce((sum, o) => sum + Number(o.total || 0), 0) || 0
        }
        
        // Calculate campaign cost (placeholder - would be actual messaging cost)
        const estimatedCostPerMessage = 0.05 // EGP per SMS/WhatsApp
        const campaignCost = sent * estimatedCostPerMessage
        
        // Calculate ROI
        const roi = campaignCost > 0 ? ((revenue - campaignCost) / campaignCost * 100) : 0
        const netProfit = revenue - campaignCost
        
        return {
          ...campaign,
          metrics: {
            total_targets: targets.length,
            sent,
            delivered: sent, // Assuming sent = delivered for now
            opened,
            clicked,
            converted,
            revenue,
            cost: campaignCost,
            roi,
            net_profit: netProfit,
            open_rate: sent > 0 ? (opened / sent * 100).toFixed(1) : '0',
            click_rate: opened > 0 ? (clicked / opened * 100).toFixed(1) : '0',
            conversion_rate: sent > 0 ? (converted / sent * 100).toFixed(1) : '0',
          },
        }
      })
    )
    
    return NextResponse.json({ campaigns: campaignsWithMetrics || [] })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const validatedData = campaignSchema.parse(body)
    
    const supabase = getServiceClient()
    
    // Create campaign
    const { data: campaign, error } = await supabase
      .from('campaigns')
      .insert({
        organization_id: org.id,
        name: validatedData.name,
        description: validatedData.description || null,
        target_segment: validatedData.target_segment,
        discount_code: validatedData.discount_code || null,
        discount_percentage: validatedData.discount_percentage || null,
        valid_from: validatedData.valid_from,
        valid_until: validatedData.valid_until,
        is_active: validatedData.is_active ?? true,
      })
      .select()
      .single()
    
    if (error) {
      console.error('Error creating campaign:', error)
      return NextResponse.json({ error: 'Failed to create campaign' }, { status: 500 })
    }
    
    // Get target customers based on segment
    const targetCustomers = await getTargetCustomers(org.id, validatedData.target_segment, supabase)
    
    // Create campaign targets
    if (targetCustomers.length > 0) {
      const targets = targetCustomers.map(customerId => ({
        campaign_id: campaign.id,
        customer_id: customerId,
      }))
      
      const { error: targetsError } = await supabase
        .from('campaign_targets')
        .insert(targets)
      
      if (targetsError) {
        console.error('Error creating campaign targets:', targetsError)
      }
    }
    
    return NextResponse.json({ campaign, target_count: targetCustomers.length }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

async function getTargetCustomers(
  organizationId: string,
  segment: string,
  supabase: ReturnType<typeof getServiceClient>
): Promise<string[]> {
  const now = new Date()
  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(now.getDate() - 30)
  const thirtyDaysAgoISO = thirtyDaysAgo.toISOString()
  
  switch (segment) {
    case 'inactive': {
      // Customers with no orders in last 30 days or never ordered
      const { data: customers, error } = await supabase
        .from('customers')
        .select('id, last_order_at')
        .eq('organization_id', organizationId)
        .or(`last_order_at.is.null,last_order_at.lt.${thirtyDaysAgoISO}`)
      
      if (error) {
        console.error('Error fetching inactive customers:', error)
        return []
      }
      
      return customers?.map(c => c.id) || []
    }
    
    case 'high_spenders': {
      // Top 20% by total_spent
      const { data: customers, error } = await supabase
        .from('customers')
        .select('id, total_spent')
        .eq('organization_id', organizationId)
        .gt('total_spent', 0)
        .order('total_spent', { ascending: false })
      
      if (error) {
        console.error('Error fetching high spenders:', error)
        return []
      }
      
      if (!customers || customers.length === 0) {
        return []
      }
      
      // Calculate top 20%
      const top20Percent = Math.max(1, Math.ceil(customers.length * 0.2))
      return customers.slice(0, top20Percent).map(c => c.id)
    }
    
    case 'birthday': {
      // For now, return empty - would need birthday field in customers table
      // For Phase 9, we'll skip birthday targeting
      return []
    }
    
    case 'all':
    default: {
      // All customers
      const { data: customers, error } = await supabase
        .from('customers')
        .select('id')
        .eq('organization_id', organizationId)
      
      if (error) {
        console.error('Error fetching all customers:', error)
        return []
      }
      
      return customers?.map(c => c.id) || []
    }
  }
}

const updateCampaignSchema = campaignSchema.extend({
  id: z.string().uuid(),
}).partial()

export async function PATCH(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const validatedData = updateCampaignSchema.parse(body)
    
    const { id, ...updateData } = validatedData
    
    const supabase = getServiceClient()
    
    const { data: campaign, error } = await supabase
      .from('campaigns')
      .update({
        name: updateData.name,
        description: updateData.description,
        target_segment: updateData.target_segment,
        discount_code: updateData.discount_code,
        discount_percentage: updateData.discount_percentage,
        valid_from: updateData.valid_from,
        valid_until: updateData.valid_until,
        is_active: updateData.is_active,
      })
      .eq('id', id)
      .eq('organization_id', org.id)
      .select()
      .single()
    
    if (error) {
      console.error('Error updating campaign:', error)
      return NextResponse.json({ error: 'Failed to update campaign' }, { status: 500 })
    }
    
    return NextResponse.json({ campaign })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const { id } = z.object({ id: z.string().uuid() }).parse(body)
    
    const supabase = getServiceClient()
    
    const { error } = await supabase
      .from('campaigns')
      .update({ is_active: false })
      .eq('id', id)
      .eq('organization_id', org.id)
    
    if (error) {
      console.error('Error deleting campaign:', error)
      return NextResponse.json({ error: 'Failed to delete campaign' }, { status: 500 })
    }
    
    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

