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

export async function GET(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const supabase = getServiceClient()
    
    const { searchParams } = new URL(request.url)
    const includeInactive = searchParams.get('include_inactive') === 'true'
    
    let query = supabase
      .from('branches')
      .select('*')
      .eq('organization_id', org.id)
    
    if (!includeInactive) {
      query = query.eq('is_active', true)
    }
    
    const { data: branches, error } = await query.order('name')
    
    if (error) {
      console.error('Error fetching branches:', error)
      return NextResponse.json({ error: 'Failed to fetch branches' }, { status: 500 })
    }
    
    return NextResponse.json({ branches: branches || [] })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

const branchSchema = z.object({
  name: z.string().min(1),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
})

export async function POST(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const validatedData = branchSchema.parse(body)
    
    const supabase = getServiceClient()
    
    const { data: branch, error } = await supabase
      .from('branches')
      .insert({
        organization_id: org.id,
        name: validatedData.name,
        address: validatedData.address || null,
        phone: validatedData.phone || null,
        email: validatedData.email || null,
        is_active: true,
      })
      .select()
      .single()
    
    if (error) {
      console.error('Error creating branch:', error)
      return NextResponse.json({ error: 'Failed to create branch' }, { status: 500 })
    }
    
    return NextResponse.json({ branch }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error creating branch:', error)
    return NextResponse.json({ error: 'Failed to create branch' }, { status: 500 })
  }
}

const updateBranchSchema = branchSchema.extend({
  id: z.string().uuid(),
  is_active: z.boolean().optional(),
})

export async function PATCH(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const validatedData = updateBranchSchema.parse(body)
    
    const { id, ...updateData } = validatedData
    
    const supabase = getServiceClient()
    
    const updatePayload: any = {
      name: updateData.name,
      address: updateData.address || null,
      phone: updateData.phone || null,
      email: updateData.email || null,
    }
    
    if (updateData.is_active !== undefined) {
      updatePayload.is_active = updateData.is_active
    }
    
    const { data: branch, error } = await supabase
      .from('branches')
      .update(updatePayload)
      .eq('id', id)
      .eq('organization_id', org.id)
      .select()
      .single()
    
    if (error) {
      console.error('Error updating branch:', error)
      return NextResponse.json({ error: 'Failed to update branch' }, { status: 500 })
    }
    
    return NextResponse.json({ branch })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error updating branch:', error)
    return NextResponse.json({ error: 'Failed to update branch' }, { status: 500 })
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
      .from('branches')
      .update({ is_active: false })
      .eq('id', id)
      .eq('organization_id', org.id)
    
    if (error) {
      console.error('Error deleting branch:', error)
      return NextResponse.json({ error: 'Failed to delete branch' }, { status: 500 })
    }
    
    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error deleting branch:', error)
    return NextResponse.json({ error: 'Failed to delete branch' }, { status: 500 })
  }
}
