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
    const limit = searchParams.get('limit')
    const visibility = searchParams.get('visibility')
    
    const supabase = getServiceClient()
    
    let query = supabase
      .from('feedback')
      .select(`
        *,
        customers (
          id,
          name,
          phone,
          email
        ),
        orders (
          order_number
        )
      `)
      .eq('organization_id', org.id)
      .order('created_at', { ascending: false })
    
    if (visibility) {
      query = query.eq('visibility', visibility)
    }
    
    if (limit) {
      query = query.limit(parseInt(limit))
    }
    
    const { data: feedback, error } = await query
    
    if (error) {
      console.error('Error fetching feedback:', error)
      return NextResponse.json({ error: 'Failed to fetch feedback' }, { status: 500 })
    }
    
    return NextResponse.json({ feedback: feedback || [] })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

