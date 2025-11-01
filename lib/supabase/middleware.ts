import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // IMPORTANT: Avoid writing any logic between createServerClient and
  // supabase.auth.getUser(). A simple mistake could make it very hard to debug
  // issues with users being randomly logged out.

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Handle organization context from subdomain
  const host = request.headers.get('host') || ''
  const parts = host.split('.')
  const subdomain = parts.length > 2 ? parts[0] : ''
  
  // Determine route type based on subdomain
  const isLanding = subdomain === 'www' || subdomain === ''
  const isApp = subdomain === 'app'
  const isCustomSubdomain = subdomain && subdomain !== 'www' && subdomain !== 'app'
  
  // Get organization context for custom subdomains
  let organizationId: string | null = null
  if (isCustomSubdomain) {
    const { data: org } = await supabase
      .from('organizations')
      .select('id')
      .eq('subdomain', subdomain)
      .single()
    
    organizationId = org?.id || null
    
    // If no organization found, redirect to landing page
    if (!organizationId && !request.nextUrl.pathname.startsWith('/auth')) {
      return NextResponse.redirect(new URL('/', request.url))
    }
  }
  
  // Store subdomain info in supabaseResponse headers for downstream access
  supabaseResponse.headers.set('x-subdomain', subdomain)
  supabaseResponse.headers.set('x-org-id', organizationId || '')
  supabaseResponse.headers.set('x-route-type', isLanding ? 'landing' : isApp ? 'app' : 'tenant')
  
  return supabaseResponse
}

