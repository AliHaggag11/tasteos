import { NextResponse } from 'next/server'

// Log errors from Apple Wallet
export async function POST(request: Request) {
  try {
    const body = await request.json()
    
    // Log errors from Apple Wallet devices
    console.error('Apple Wallet error log:', body)
    
    return NextResponse.json({ status: 'logged' }, { status: 200 })
  } catch (error) {
    console.error('Error logging:', error)
    return NextResponse.json({ error: 'Failed to log' }, { status: 500 })
  }
}

