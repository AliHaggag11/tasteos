import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { z } from 'zod'

const loginSchema = z.object({
  email: z.string().email(),
  redirectTo: z.string().optional(),
})

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { email, redirectTo } = loginSchema.parse(body)
    
    const supabase = await createClient()
    
    const redirectUrl = redirectTo || `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/auth/callback`
    
    const { data, error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: redirectUrl,
        shouldCreateUser: true, // Allow auto-creating users for magic link
      },
    })
    
    if (error) {
      console.error('Magic link error:', error)
      return NextResponse.json({ 
        error: error.message || 'Failed to send magic link',
        hint: process.env.NODE_ENV === 'development' 
          ? 'Check Supabase dashboard logs for the magic link, or configure SMTP in project settings.'
          : undefined
      }, { status: 400 })
    }
    
    // In development, log helpful information
    if (process.env.NODE_ENV === 'development') {
      console.log('Magic link sent to:', email)
      console.log('Redirect URL:', redirectUrl)
      console.log('Note: Check Supabase dashboard logs or configure SMTP for email delivery')
    }
    
    return NextResponse.json({ 
      success: true, 
      message: 'Check your email for the login link!',
      hint: process.env.NODE_ENV === 'development' 
        ? 'If you don\'t receive an email, check Supabase dashboard logs or see SUPABASE_EMAIL_SETUP.md'
        : undefined
    })
  } catch (error) {
    console.error('Login route error:', error)
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid email', details: error.errors }, { status: 400 })
    }
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}
