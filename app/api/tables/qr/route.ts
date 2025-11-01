import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import QRCode from 'qrcode'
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

const createTableSchema = z.object({
  branch_id: z.string().uuid(),
  table_number: z.string().min(1),
})

export async function POST(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const { branch_id, table_number } = createTableSchema.parse(body)
    
    const supabase = getServiceClient()
    
    // Check if table already exists
    const { data: existingTable } = await supabase
      .from('tables')
      .select('id')
      .eq('branch_id', branch_id)
      .eq('table_number', table_number)
      .maybeSingle()
    
    if (existingTable) {
      return NextResponse.json({ 
        error: 'Table number already exists for this branch' 
      }, { status: 400 })
    }
    
    // Generate QR code URL
    const qrUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/menu?table=${branch_id}-${table_number}`
    const qrCodeDataURL = await QRCode.toDataURL(qrUrl)
    
    // Create table record
    const { data: table, error } = await supabase
      .from('tables')
      .insert({
        branch_id,
        table_number,
        qr_code_url: qrCodeDataURL,
      })
      .select()
      .single()
    
    if (error) {
      console.error('Error creating table:', error)
      return NextResponse.json({ error: 'Failed to create table' }, { status: 500 })
    }
    
    return NextResponse.json({ 
      table,
      qr_code: qrCodeDataURL,
      qr_url: qrUrl 
    }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error generating QR code:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

export async function GET(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const { searchParams } = new URL(request.url)
    const branchId = searchParams.get('branch_id')
    
    const supabase = getServiceClient()
    
    // First get mirrored branches for this org
    const { data: orgBranches } = await supabase
      .from('branches')
      .select('id')
      .eq('organization_id', org.id)
      .eq('is_active', true)
    
    const branchIds = orgBranches?.map(b => b.id) || []
    
    if (branchIds.length === 0) {
      return NextResponse.json({ tables: [] })
    }
    
    let query = supabase
      .from('tables')
      .select(`
        *,
        branches (
          id,
          name
        )
      `)
      .in('branch_id', branchIds)
    
    if (branchId) {
      query = query.eq('branch_id', branchId)
    }
    
    const { data: tables, error } = await query
    
    if (error) {
      console.error('Error fetching tables:', error)
      return NextResponse.json({ error: 'Failed to fetch tables' }, { status: 500 })
    }
    
    return NextResponse.json({ tables: tables || [] })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

