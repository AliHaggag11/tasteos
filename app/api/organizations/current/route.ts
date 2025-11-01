import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'

export async function GET() {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }
    
    return NextResponse.json({
      organization: {
        id: org.id,
        name: org.name,
        subdomain: org.subdomain,
      }
    })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

