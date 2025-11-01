import { NextResponse } from 'next/server'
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

async function getOrganizationBySlug(slug: string) {
  const supabase = getServiceClient()
  const { data } = await supabase
    .from('organizations')
    .select('id, name, subdomain')
    .eq('subdomain', slug)
    .single()
  return data
}

async function getPublicFeedback(organizationId: string) {
  const supabase = getServiceClient()
  const { data } = await supabase
    .from('feedback')
    .select(`
      id,
      rating,
      comment,
      sentiment,
      created_at,
      customers (
        name
      )
    `)
    .eq('organization_id', organizationId)
    .eq('visibility', 'public')
    .eq('is_featured', false)
    .order('created_at', { ascending: false })
    .limit(20)
  
  return data || []
}

async function getFeaturedFeedback(organizationId: string) {
  const supabase = getServiceClient()
  const { data } = await supabase
    .from('feedback')
    .select(`
      id,
      rating,
      comment,
      sentiment,
      created_at,
      customers (
        name
      )
    `)
    .eq('organization_id', organizationId)
    .eq('visibility', 'public')
    .eq('is_featured', true)
    .order('created_at', { ascending: false })
    .limit(6)
  
  return data || []
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ orgSlug: string }> }
) {
  try {
    const { orgSlug } = await params
    const org = await getOrganizationBySlug(orgSlug)
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const [publicFeedback, featuredFeedback] = await Promise.all([
      getPublicFeedback(org.id),
      getFeaturedFeedback(org.id),
    ])
    
    return NextResponse.json({
      organization: {
        id: org.id,
        name: org.name,
        subdomain: org.subdomain,
      },
      public: publicFeedback,
      featured: featuredFeedback,
    })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

