import { GoogleGenerativeAI } from '@google/generative-ai'

const apiKey = process.env.GEMINI_API_KEY

if (!apiKey) {
  throw new Error('GEMINI_API_KEY is not set')
}

const genAI = new GoogleGenerativeAI(apiKey)

export async function generateCampaignCopy(data: {
  campaignType: string
  discountCode?: string
  discountPercentage?: number
  targetSegment?: string
  tone?: 'friendly' | 'professional' | 'casual' | 'urgent'
  organizationName?: string
}) {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' })
  
  const segmentNames: Record<string, string> = {
    inactive: 'inactive customers who haven\'t ordered recently',
    high_spenders: 'VIP customers who are high spenders',
    birthday: 'customers celebrating their birthday',
    all: 'all customers',
  }
  
  const prompt = `
Generate a compelling marketing campaign message for a restaurant called "${data.organizationName || 'our restaurant'}".

Campaign Details:
- Type: ${data.campaignType}
- Target: ${segmentNames[data.targetSegment || 'all'] || data.targetSegment || 'all customers'}
${data.discountPercentage ? `- Discount: ${data.discountPercentage}% off` : ''}
${data.discountCode ? `- Promo Code: ${data.discountCode}` : ''}
- Tone: ${data.tone || 'friendly'}

Requirements:
1. Keep the message concise (max 160 characters for SMS/WhatsApp, can be longer for email)
2. Use ${data.tone || 'friendly'} tone
3. Include a clear call-to-action
4. Make it feel personal and engaging
5. Highlight the value proposition
${data.discountPercentage ? '6. Emphasize the discount offer' : ''}
${data.discountCode ? '7. Include the promo code prominently' : ''}

For inactive customers: Focus on re-engagement, remind them why they love us
For high spenders: Make them feel valued, offer exclusive benefits
For all customers: Create excitement and urgency

Return JSON format:
{
  "subject": "Email subject line (if applicable)",
  "message": "Main campaign message (SMS/WhatsApp friendly)",
  "longForm": "Extended message for email campaigns",
  "callToAction": "Clear call-to-action text"
}

Make it persuasive but not pushy. Show genuine value.
`

  try {
    const result = await model.generateContent(prompt)
    const response = await result.response
    const text = response.text()
    
    // Extract JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0])
      return {
        subject: parsed.subject || `${data.campaignType} - ${data.organizationName || 'Special Offer'}`,
        message: parsed.message || parsed.longForm || 'We have a special offer for you!',
        longForm: parsed.longForm || parsed.message || 'We have a special offer for you!',
        callToAction: parsed.callToAction || 'Order now',
      }
    }
    
    // Fallback if JSON parsing fails
    return {
      subject: `${data.campaignType} - ${data.organizationName || 'Special Offer'}`,
      message: text.substring(0, 160),
      longForm: text,
      callToAction: 'Order now',
    }
  } catch (error) {
    console.error('Gemini API error:', error)
    // Return fallback message
    const fallbackMessage = data.discountPercentage 
      ? `Special offer from ${data.organizationName || 'us'}! Get ${data.discountPercentage}% off ${data.discountCode ? `with code ${data.discountCode}` : ''}. Order now!`
      : `Special offer from ${data.organizationName || 'us'}! Order now and enjoy great food!`
    
    return {
      subject: `${data.campaignType} - ${data.organizationName || 'Special Offer'}`,
      message: fallbackMessage,
      longForm: fallbackMessage,
      callToAction: 'Order now',
    }
  }
}

