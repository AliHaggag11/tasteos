import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'
import { generateCampaignCopy } from '@/lib/ai/campaign'

export async function POST(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    const body = await request.json()
    const { 
      campaignType, 
      discountCode, 
      discountPercentage, 
      targetSegment,
      tone = 'friendly'
    } = body
    
    if (!campaignType) {
      return NextResponse.json({ error: 'Campaign type is required' }, { status: 400 })
    }
    
    const copy = await generateCampaignCopy({
      campaignType,
      discountCode,
      discountPercentage,
      targetSegment,
      tone,
      organizationName: org.name,
    })
    
    return NextResponse.json({ copy })
  } catch (error) {
    console.error('Error generating campaign copy:', error)
    return NextResponse.json({ 
      error: 'Failed to generate campaign copy',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

