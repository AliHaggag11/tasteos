import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  try {
    const requestUrl = new URL(request.url)
    const origin = requestUrl.origin
    const redirectTo = requestUrl.searchParams.get('redirect_to') || `${origin}/app`
    
    const supabase = await createClient()
    
    // Generate OAuth URL
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${origin}/api/auth/callback?next=${encodeURIComponent(redirectTo)}`,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    })
    
    if (error) {
      console.error('OAuth error:', error)
      return NextResponse.json({ error: 'Failed to initiate OAuth' }, { status: 500 })
    }
    
    if (data.url) {
      return NextResponse.redirect(data.url)
    }
    
    return NextResponse.json({ error: 'No OAuth URL generated' }, { status: 500 })
  } catch (error) {
    console.error('OAuth route error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

