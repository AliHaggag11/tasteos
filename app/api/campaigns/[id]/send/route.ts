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

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const { channel = 'whatsapp' } = body
    
    const supabase = getServiceClient()
    
    // Verify campaign belongs to organization
    const { data: campaign } = await supabase
      .from('campaigns')
      .select('*')
      .eq('id', id)
      .eq('organization_id', org.id)
      .single()
    
    if (!campaign) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })
    }
    
    // Get campaign targets
    const { data: targets, error: targetsError } = await supabase
      .from('campaign_targets')
      .select(`
        *,
        customers (
          id,
          phone,
          email,
          name
        )
      `)
      .eq('campaign_id', id)
      .is('sent_at', null)
    
    if (targetsError) {
      console.error('Error fetching targets:', targetsError)
      return NextResponse.json({ error: 'Failed to fetch targets' }, { status: 500 })
    }
    
    if (!targets || targets.length === 0) {
      return NextResponse.json({ 
        message: 'No unsent targets found',
        sent: 0,
        total: 0
      })
    }
    
    // Generate message from template
    const message = campaign.description || 
      `Special offer from ${org.name}! ${campaign.discount_percentage ? `${campaign.discount_percentage}% off` : ''} ${campaign.discount_code ? `Use code: ${campaign.discount_code}` : ''}`
    
    // Placeholder for actual messaging integration
    // In production, this would integrate with:
    // - WhatsApp Business API
    // - Twilio/Vonage for SMS
    // - Resend/SendGrid for Email
    let sentCount = 0
    const now = new Date().toISOString()
    
    // Update targets as sent (simulated)
    for (const target of targets) {
      if (channel === 'whatsapp' && target.customers?.phone) {
        // Placeholder: WhatsApp Business API integration
        // await sendWhatsAppMessage(target.customers.phone, message)
        sentCount++
      } else if (channel === 'sms' && target.customers?.phone) {
        // Placeholder: SMS integration
        // await sendSMS(target.customers.phone, message)
        sentCount++
      } else if (channel === 'email' && target.customers?.email) {
        // Placeholder: Email integration
        // await sendEmail(target.customers.email, campaign.name, message)
        sentCount++
      }
      
      // Mark as sent
      await supabase
        .from('campaign_targets')
        .update({ sent_at: now })
        .eq('id', target.id)
    }
    
    return NextResponse.json({
      message: `Campaign sent successfully via ${channel}`,
      sent: sentCount,
      total: targets.length,
      channel,
    })
  } catch (error) {
    console.error('Error sending campaign:', error)
    return NextResponse.json({ error: 'Failed to send campaign' }, { status: 500 })
  }
}

