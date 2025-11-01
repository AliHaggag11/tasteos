import { createClient } from '@/lib/supabase/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { z } from 'zod'

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  organizationName: z.string().min(1),
  subdomain: z.string().regex(/^[a-z0-9-]+$/).min(3),
})

// Create service role client for admin operations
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

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { email, password, organizationName, subdomain } = signupSchema.parse(body)
    
    const supabase = await createClient()
    const serviceClient = getServiceClient()
    
    // Check if subdomain is already taken (using service client to bypass RLS)
    const { data: existingOrg } = await serviceClient
      .from('organizations')
      .select('id')
      .eq('subdomain', subdomain)
      .maybeSingle()
    
    if (existingOrg) {
      return NextResponse.json({ 
        error: 'Subdomain already taken. Please choose another.' 
      }, { status: 400 })
    }
    
    // Create user account
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/callback`,
      },
    })
    
    if (authError || !authData.user) {
      console.error('Auth error:', authError)
      return NextResponse.json({ 
        error: authError?.message || 'Failed to create account' 
      }, { status: 400 })
    }
    
    // Create organization using service client to bypass RLS
    const { data: orgData, error: orgError } = await serviceClient
      .from('organizations')
      .insert({
        name: organizationName,
        subdomain: subdomain,
      })
      .select()
      .single()
    
    if (orgError || !orgData) {
      console.error('Organization creation error:', orgError)
      // Rollback: delete user if org creation fails
      try {
        await serviceClient.auth.admin.deleteUser(authData.user.id)
      } catch (deleteError) {
        console.error('Failed to delete user during rollback:', deleteError)
      }
      return NextResponse.json({ 
        error: orgError?.message || 'Failed to create organization',
        details: orgError 
      }, { status: 500 })
    }
    
    // Create membership with owner role using service client
    const { error: memberError } = await serviceClient
      .from('organization_members')
      .insert({
        organization_id: orgData.id,
        user_id: authData.user.id,
        role: 'owner',
      })
    
    if (memberError) {
      console.error('Membership creation error:', memberError)
      // Rollback: delete org and user
      await serviceClient.from('organizations').delete().eq('id', orgData.id)
      try {
        await serviceClient.auth.admin.deleteUser(authData.user.id)
      } catch (deleteError) {
        console.error('Failed to delete user during rollback:', deleteError)
      }
      return NextResponse.json({ 
        error: memberError?.message || 'Failed to create membership',
        details: memberError 
      }, { status: 500 })
    }
    
    return NextResponse.json({ 
      success: true, 
      message: 'Account created! Check your email to verify.',
      organizationId: orgData.id,
    })
  } catch (error) {
    console.error('Signup error:', error)
    if (error instanceof z.ZodError) {
      return NextResponse.json({ 
        error: 'Invalid input',
        details: error.errors 
      }, { status: 400 })
    }
    return NextResponse.json({ 
      error: 'Something went wrong',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
