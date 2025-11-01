import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'
import { hasAccess } from '@/lib/utils/auth'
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

const loyaltyRuleSchema = z.object({
  name: z.string().min(1),
  points_per_dollar: z.number().positive(),
  visit_threshold: z.number().int().positive().optional(),
  visit_reward: z.string().optional(),
  tier_thresholds: z.record(z.number()).optional(),
  point_expiry_days: z.number().int().positive().optional(),
  is_active: z.boolean().optional(),
})

export async function GET() {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const supabase = getServiceClient()
    
    const { data: rules, error } = await supabase
      .from('loyalty_rules')
      .select('*')
      .eq('organization_id', org.id)
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('Error fetching loyalty rules:', error)
      return NextResponse.json({ error: 'Failed to fetch loyalty rules' }, { status: 500 })
    }
    
    return NextResponse.json({ rules: rules || [] })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

const createRuleSchema = loyaltyRuleSchema

export async function POST(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const access = await hasAccess(org.id, 'owner')
    if (!access) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }
    
    const body = await request.json()
    const validatedData = createRuleSchema.parse(body)
    
    const supabase = getServiceClient()
    
    // Deactivate other rules if this one is active
    if (validatedData.is_active !== false) {
      await supabase
        .from('loyalty_rules')
        .update({ is_active: false })
        .eq('organization_id', org.id)
    }
    
    const { data: rule, error } = await supabase
      .from('loyalty_rules')
      .insert({
        organization_id: org.id,
        name: validatedData.name,
        points_per_dollar: validatedData.points_per_dollar,
        visit_threshold: validatedData.visit_threshold || null,
        visit_reward: validatedData.visit_reward || null,
        tier_thresholds: validatedData.tier_thresholds || null,
        point_expiry_days: validatedData.point_expiry_days || null,
        is_active: validatedData.is_active !== false,
      })
      .select()
      .single()
    
    if (error) {
      console.error('Error creating loyalty rule:', error)
      return NextResponse.json({ error: 'Failed to create loyalty rule' }, { status: 500 })
    }
    
    return NextResponse.json({ rule }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

const updateRuleSchema = loyaltyRuleSchema.extend({
  id: z.string().uuid(),
})

export async function PATCH(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const access = await hasAccess(org.id, 'owner')
    if (!access) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }
    
    const body = await request.json()
    const { id, ...updateData } = updateRuleSchema.parse(body)
    
    const supabase = getServiceClient()
    
    // If activating this rule, deactivate others
    if (updateData.is_active === true) {
      await supabase
        .from('loyalty_rules')
        .update({ is_active: false })
        .eq('organization_id', org.id)
        .neq('id', id)
    }
    
    const { data: rule, error } = await supabase
      .from('loyalty_rules')
      .update({
        name: updateData.name,
        points_per_dollar: updateData.points_per_dollar,
        visit_threshold: updateData.visit_threshold || null,
        visit_reward: updateData.visit_reward || null,
        tier_thresholds: updateData.tier_thresholds || null,
        point_expiry_days: updateData.point_expiry_days || null,
        is_active: updateData.is_active !== undefined ? updateData.is_active : true,
      })
      .eq('id', id)
      .eq('organization_id', org.id)
      .select()
      .single()
    
    if (error) {
      console.error('Error updating loyalty rule:', error)
      return NextResponse.json({ error: 'Failed to update loyalty rule' }, { status: 500 })
    }
    
    return NextResponse.json({ rule })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

