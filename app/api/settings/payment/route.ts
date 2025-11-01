import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'
import { savePaymentCredentials } from '@/lib/api/payment-credentials'
import { hasAccess } from '@/lib/utils/auth'
import { z } from 'zod'

const credentialsSchema = z.object({
  api_key: z.string(),
  secret_key: z.string(),
  hmac_key: z.string(),
  public_key: z.string(),
  integration_ids: z.object({
    card: z.number().optional(),
    wallet: z.number().optional(),
  }).optional(),
})

export async function POST(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    // Check if user has owner access
    const hasPermission = await hasAccess(org.id, 'owner')
    if (!hasPermission) {
      return NextResponse.json({ error: 'Only owners can configure payment settings' }, { status: 403 })
    }
    
    const body = await request.json()
    const validatedData = credentialsSchema.parse(body)
    
    await savePaymentCredentials(org.id, validatedData)
    
    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    console.error('Error saving payment credentials:', error)
    return NextResponse.json({ error: 'Failed to save credentials' }, { status: 500 })
  }
}

